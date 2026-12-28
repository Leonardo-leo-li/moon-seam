///|
/// A protected rectangle in canvas millimetres. The top-left corner is (0, 0).
/// Each vertical or horizontal seam crossing its interior incurs its weight.
pub(all) struct Region {
  x : Int32
  y : Int32
  w : Int32
  h : Int32
  weight : Int32
}

///|
/// Page rotation swaps paper dimensions only. All distances are integral mm.
pub(all) struct Request {
  w : Int32
  h : Int32
  pw : Int32
  ph : Int32
  margin : Int32
  overlap : Int32
  rotate : Bool
  boxes : Array[Region]
}

///|
/// One axis of the layout. Seams are measured in half-mm ticks from the
/// canvas origin. Printable intervals start at -offset + i * step, in mm.
pub struct Axis {
  count : Int32
  usable : Int32
  step : Int32
  slack : Int32
  offset : Int32
  seams2 : Array[Int32]
  cost : Int32
  center_cost : Int32
  center_distance2 : Int32
}

///|
/// The chosen paper size is reported after rotation. The baseline center_cost
/// uses the same orientation, with both offsets rounded down when necessary.
pub struct Layout {
  rotated : Bool
  pw : Int32
  ph : Int32
  x : Axis
  y : Axis
  pages : Int32
  cost : Int32
  center_cost : Int32
  center_distance2 : Int32
}

///|
// U + (n - 1) * step must cover length. A single page can fit even when
// length is less than overlap, so avoid an unguarded ceiling formula.
fn sheet_count(length : Int32, usable : Int32, step : Int32) -> Int32 {
  if length <= usable {
    1
  } else {
    1 + (length - usable + step - 1) / step
  }
}

///|
// For each boundary and rectangle, charge every crossing offset at once.
// All comparisons use half-mm ticks, including odd overlaps. Clamping before
// division avoids any dependence on signed division rounding.
fn choose_axis(
  length : Int32,
  usable : Int32,
  count : Int32,
  overlap : Int32,
  boxes : Array[Region],
  horizontal_axis : Bool,
) -> Axis {
  let step = usable - overlap
  let slack = usable + (count - 1) * step - length
  let center = slack / 2
  if count == 1 {
    return {
      count,
      usable,
      step,
      slack,
      offset: center,
      seams2: [],
      cost: 0,
      center_cost: 0,
      center_distance2: slack % 2,
    }
  }
  let delta = Array::make(slack + 2, 0)
  for i = 1; i < count; i = i + 1 {
    let base2 = 2 * i * step + overlap
    for box in boxes {
      let lo2 = 2 * (if horizontal_axis { box.x } else { box.y })
      let hi2 = lo2 + 2 * (if horizontal_axis { box.w } else { box.h })
      // lo2 < base2 - 2 * offset < hi2. Touching an edge is free.
      if base2 <= lo2 || base2 - 2 * slack >= hi2 {
        continue
      }
      let first = if base2 < hi2 { 0 } else { (base2 - hi2) / 2 + 1 }
      let last = ((base2 - lo2 - 1) / 2).min(slack)
      if first <= last {
        delta[first] += box.weight
        delta[last + 1] -= box.weight
      }
    }
  }
  let mut cost = 0
  let mut center_cost = 0
  let mut best_cost = 0
  let mut offset = 0
  let mut distance = slack
  for pos = 0; pos <= slack; pos = pos + 1 {
    cost += delta[pos]
    if pos == center {
      center_cost = cost
    }
    let d = (2 * pos - slack).abs()
    // Ascending traversal keeps the smaller offset on exact ties.
    if pos == 0 || cost < best_cost || (cost == best_cost && d < distance) {
      best_cost = cost
      offset = pos
      distance = d
    }
  }
  let seams2 : Array[Int32] = []
  for i = 1; i < count; i = i + 1 {
    seams2.push(2 * (i * step - offset) + overlap)
  }
  {
    count,
    usable,
    step,
    slack,
    offset,
    seams2,
    cost: best_cost,
    center_cost,
    center_distance2: distance,
  }
}

///|
fn candidate(req : Request, rotated : Bool) -> Layout? {
  let pw = if rotated { req.ph } else { req.pw }
  let ph = if rotated { req.pw } else { req.ph }
  let uw = pw - 2 * req.margin
  let uh = ph - 2 * req.margin
  let cols = sheet_count(req.w, uw, uw - req.overlap)
  let rows = sheet_count(req.h, uh, uh - req.overlap)
  // Check before multiplying: both counts can be as large as 100000.
  if cols > 400 / rows {
    return None
  }
  let x = choose_axis(req.w, uw, cols, req.overlap, req.boxes, true)
  let y = choose_axis(req.h, uh, rows, req.overlap, req.boxes, false)
  Some({
    rotated,
    pw,
    ph,
    x,
    y,
    pages: cols * rows,
    cost: x.cost + y.cost,
    center_cost: x.center_cost + y.center_cost,
    center_distance2: x.center_distance2 + y.center_distance2,
  })
}

///|
fn better(a : Layout, b : Layout) -> Bool {
  if a.pages != b.pages {
    a.pages < b.pages
  } else if a.cost != b.cost {
    a.cost < b.cost
  } else {
    a.center_distance2 < b.center_distance2
  }
}

///|
/// Minimize the number of sheets, crossing cost, then distance to center.
/// Prefer unrotated paper on a tie, then smaller offsets. The layout covers
/// the entire canvas at 1:1. Returns a stable error code on invalid input.
pub fn plan(req : Request) -> Result[Layout, String] {
  plan_with_clearance(req, 0)
}

///|
/// Expand every valid rectangle on all four sides by 0 to 50 mm, clipping
/// to the canvas. Both costs use the expanded boxes and original weights.
/// A join exactly on an expanded edge is allowed.
pub fn plan_with_clearance(
  req : Request,
  extra_mm : Int32,
) -> Result[Layout, String] {
  if req.w < 1 || req.h < 1 || req.w > 100000 || req.h > 100000 {
    return Err("CANVAS")
  }
  if req.pw < 1 || req.ph < 1 || req.pw > 2000 || req.ph > 2000 {
    return Err("PAPER")
  }
  let short = req.pw.min(req.ph)
  if req.margin < 0 || req.margin > (short - 1) / 2 {
    return Err("MARGIN")
  }
  if req.overlap < 0 || req.overlap >= short - 2 * req.margin {
    return Err("OVERLAP")
  }
  if req.boxes.length() > 256 {
    return Err("BOXES")
  }
  for box in req.boxes {
    if box.x < 0 ||
      box.y < 0 ||
      box.w < 1 ||
      box.h < 1 ||
      box.x > req.w - box.w ||
      box.y > req.h - box.h ||
      box.weight < 1 ||
      box.weight > 1000 {
      return Err("BOX")
    }
  }
  if extra_mm < 0 || extra_mm > 50 {
    return Err("CLEARANCE")
  }
  let req = if extra_mm == 0 {
    req
  } else {
    let boxes : Array[Region] = []
    for box in req.boxes {
      let x = (box.x - extra_mm).max(0)
      let y = (box.y - extra_mm).max(0)
      let right = (box.x + box.w + extra_mm).min(req.w)
      let bottom = (box.y + box.h + extra_mm).min(req.h)
      boxes.push({ x, y, w: right - x, h: bottom - y, weight: box.weight, })
    }
    { ..req, boxes, }
  }
  let normal = candidate(req, false)
  if req.rotate && req.pw != req.ph {
    if candidate(req, true) is Some(turned) {
      match normal {
        None => return Ok(turned)
        Some(upright) => if better(turned, upright) { return Ok(turned) }
      }
    }
  }
  match normal {
    Some(layout) => Ok(layout)
    None => Err("PAGES")
  }
}
