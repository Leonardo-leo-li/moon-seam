///|
#derive(@json.FromJson)
priv struct WireInput {
  w : Int32
  h : Int32
  pw : Int32
  ph : Int32
  margin : Int32
  overlap : Int32
  rotate : Bool
  boxes : Array[Array[Int32]]
}

///|
// The JSON decoder reads numbers as doubles. A tiny fraction can round to
// zero or a nearby integer. Check the exact decimal scale of each validated
// JSON number before using it as an integral measurement or weight.
fn integral_literal(token : String) -> Bool {
  let mut fractional = false
  let mut in_exponent = false
  let mut digits_after_point = 0
  let mut trailing_zeros = 0
  let mut nonzero = false
  let mut sign = 1
  let mut exponent = 0
  for c in token.iter() {
    if in_exponent {
      if c == '-' {
        sign = -1
      } else if c != '+' {
        // No literal can contain this many fractional digits in one request.
        exponent = (10 * exponent + c.to_int() - '0').min(65537)
      }
    } else if c == 'e' || c == 'E' {
      in_exponent = true
    } else if c == '.' {
      fractional = true
    } else if c != '-' {
      if fractional {
        digits_after_point += 1
      }
      if c == '0' {
        trailing_zeros += 1
      } else {
        trailing_zeros = 0
        nonzero = true
      }
    }
  }
  !nonzero || digits_after_point - trailing_zeros <= sign * exponent
}

///|
fn all_integral(value : Json) -> Bool {
  match value {
    Number(_, repr~) =>
      match repr {
        Some(token) => integral_literal(token)
        None => false
      }
    Object(fields) => fields.values().all(all_integral)
    Array(items) => items.iter().all(all_integral)
    _ => true
  }
}

///|
fn decode(input : String) -> Result[@seam.Request, String] {
  if input.length() > 65536 {
    return Err("JSON")
  }
  let parsed = @json.parse(
    input[:],
    reject_duplicate_keys=true,
    preserve_number_repr=true,
  ) catch {
    _ => return Err("JSON")
  }
  guard parsed is Object(fields) && fields.length() == 8 else {
    return Err("SCHEMA")
  }
  let wire : WireInput = @json.from_json(parsed) catch {
    _ => return Err("SCHEMA")
  }
  if wire.boxes.length() > 256 {
    return Err("BOXES")
  }
  if !all_integral(parsed) {
    return Err("SCHEMA")
  }
  let boxes : Array[@seam.Region] = []
  for item in wire.boxes {
    if item.length() != 5 {
      return Err("BOX")
    }
    boxes.push({
      x: item[0],
      y: item[1],
      w: item[2],
      h: item[3],
      weight: item[4],
    })
  }
  Ok({
    w: wire.w,
    h: wire.h,
    pw: wire.pw,
    ph: wire.ph,
    margin: wire.margin,
    overlap: wire.overlap,
    rotate: wire.rotate,
    boxes,
  })
}

///|
fn failure(code : String) -> String {
  let out : Json = { "ok": false, "error": @json.to_json(code) }
  out.stringify()
}

///|
fn millimetres(ticks : Array[Int32]) -> Json {
  @json.to_json(ticks.map(t => t.to_double() / 2.0))
}

///|
/// JSON adapter for browser and Node.js clients. Coordinates are in mm.
/// Error responses include only the code, never the request data.
#export_name("plan")
pub fn plan(input : String) -> String {
  plan_with_clearance(input, 0)
}

///|
#cfg(target="js")
extern "js" fn is_integer(n : Int32) -> Bool =
  #| (n) => Number.isInteger(n)

///|
#cfg(not(target="js"))
fn is_integer(_n : Int32) -> Bool {
  true
}

///|
/// Same wire format as plan, with a separate integer trim allowance in mm.
#export_name("plan_with_clearance")
pub fn plan_with_clearance(input : String, extra_mm : Int32) -> String {
  plan_with_budget(input, extra_mm, 0)
}

///|
/// Keep the input schema and response fields unchanged. The budget is a
/// separate count of extra sheets, independent of the clearance in mm.
#export_name("plan_with_budget")
pub fn plan_with_budget(
  input : String,
  extra_mm : Int32,
  extra_pages : Int32,
) -> String {
  let request = match decode(input) {
    Ok(request) => request
    Err(code) => return failure(code)
  }
  if !is_integer(extra_mm) {
    return failure("CLEARANCE")
  }
  if !is_integer(extra_pages) {
    return failure("BUDGET")
  }
  let layout = match @seam.plan_with_budget(request, extra_mm, extra_pages) {
    Ok(layout) => layout
    Err(code) => return failure(code)
  }
  let x = layout.x
  let y = layout.y
  let out : Json = {
    "ok": true,
    "rotated": @json.to_json(layout.rotated),
    "pw": @json.to_json(layout.pw),
    "ph": @json.to_json(layout.ph),
    "usableW": @json.to_json(x.usable),
    "usableH": @json.to_json(y.usable),
    "cols": @json.to_json(x.count),
    "rows": @json.to_json(y.count),
    "pages": @json.to_json(layout.pages),
    "offsetX": @json.to_json(x.offset),
    "offsetY": @json.to_json(y.offset),
    "slackX": @json.to_json(x.slack),
    "slackY": @json.to_json(y.slack),
    "seamsX": millimetres(x.seams2),
    "seamsY": millimetres(y.seams2),
    "cost": @json.to_json(layout.cost),
    "centerCost": @json.to_json(layout.center_cost),
    "centerDistance2": @json.to_json(layout.center_distance2),
  }
  out.stringify()
}
