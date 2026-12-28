///|
test "clearance moves the join off the logo without adding sheets" {
  let req = poster()
  let original = @moon-seam.plan(req).unwrap()
  let padded = @moon-seam.plan_with_clearance(req, 3).unwrap()
  assert_eq(padded.pages, original.pages)
  assert_eq(padded.x.seams2, [366])
  assert_eq(padded.cost, 0)
  assert_eq(padded.center_cost, 7)
  assert_eq(req.boxes[0].x, 170)
  assert_eq(req.boxes[0].w, 10)
}

///|
test "clip at all four boundaries and count the padded area on both axes" {
  let req : @moon-seam.Request = {
    w: 20,
    h: 20,
    pw: 10,
    ph: 10,
    margin: 0,
    overlap: 0,
    rotate: true,
    boxes: [
      { x: 0, y: 0, w: 1, h: 1, weight: 5, },
      { x: 19, y: 19, w: 1, h: 1, weight: 2, },
    ],
  }
  let base = @moon-seam.plan(req).unwrap()
  let touch = @moon-seam.plan_with_clearance(req, 9).unwrap()
  let padded = @moon-seam.plan_with_clearance(req, 50).unwrap()
  assert_eq(base.center_cost, 0)
  assert_eq(touch.cost, 0)
  assert_eq(padded.pages, base.pages)
  assert_eq(padded.center_cost, 14)
  assert_eq(padded.cost, 14)
}

///|
test "validate original regions before expanding and check allowance bounds" {
  let req = poster()
  let bad : @moon-seam.Request = {
    ..req,
    boxes: [{ x: -1, y: 0, w: 20, h: 10, weight: 7, }],
  }
  assert_true(@moon-seam.plan_with_clearance(bad, 50) is Err("BOX"))
  assert_true(@moon-seam.plan_with_clearance(bad, -1) is Err("BOX"))
  for mm in [-1, 51, 2147483647] {
    assert_true(@moon-seam.plan_with_clearance(req, mm) is Err("CLEARANCE"))
  }
}

///|
fn poster() -> @moon-seam.Request {
  {
    w: 350,
    h: 150,
    pw: 210,
    ph: 297,
    margin: 10,
    overlap: 10,
    rotate: false,
    boxes: [{ x: 170, y: 40, w: 10, h: 10, weight: 7, }],
  }
}

///|
fn rejection(request : @moon-seam.Request) -> String {
  match @moon-seam.plan(request) {
    Err(code) => code
    Ok(_) => "UNEXPECTED_SUCCESS"
  }
}

///|
test "shift five millimetres to put the seam on the logo edge" {
  let req = poster()
  let a = @moon-seam.plan(req).unwrap()
  assert_eq(a.pages, 2)
  assert_eq(a.x.usable, 190)
  assert_eq(a.x.step, 180)
  assert_eq(a.x.slack, 20)
  assert_eq(a.x.offset, 5)
  assert_eq(a.x.seams2, [360])
  assert_eq(a.y.offset, 63)
  assert_eq(a.y.seams2.length(), 0)
  assert_eq(a.center_cost, 7)
  assert_eq(a.cost, 0)
  assert_eq(a.center_distance2, 11)
  assert_eq(req.boxes[0].x, 170)
}

///|
test "odd overlap leaves an unavoidable half-millimetre seam" {
  let req = poster()
  let a = @moon-seam.plan({
    ..req,
    w: 375,
    overlap: 5,
    boxes: [{ x: 187, y: 0, w: 1, h: 150, weight: 9, }],
  }).unwrap()
  assert_eq(a.x.seams2, [375])
  assert_eq(a.x.slack, 0)
  assert_eq(a.cost, 9)
  assert_eq(a.center_cost, 9)
}

///|
test "count both axes per line and per box, including overlapping boxes" {
  let a = @moon-seam.plan({
    w: 30,
    h: 20,
    pw: 10,
    ph: 10,
    margin: 0,
    overlap: 0,
    rotate: true,
    boxes: [
      { x: 0, y: 0, w: 30, h: 20, weight: 5, },
      { x: 9, y: 9, w: 2, h: 2, weight: 6, },
      { x: 10, y: 10, w: 10, h: 10, weight: 101, },
    ],
  }).unwrap()
  assert_eq(a.x.seams2, [20, 40])
  assert_eq(a.y.seams2, [20])
  assert_eq(a.x.cost, 16)
  assert_eq(a.y.cost, 11)
  assert_eq(a.cost, 27)
  assert_false(a.rotated)
}

///|
test "prefer a lower cost even when it means moving to the outer limit" {
  let a = @moon-seam.plan({
    w: 26,
    h: 4,
    pw: 10,
    ph: 4,
    margin: 0,
    overlap: 0,
    rotate: false,
    boxes: [
      { x: 5, y: 0, w: 2, h: 2, weight: 1, },
      { x: 6, y: 0, w: 5, h: 2, weight: 8, },
    ],
  }).unwrap()
  assert_eq(a.x.offset, 4)
  assert_eq(a.x.seams2, [12, 32])
  assert_eq(a.center_cost, 8)
  assert_eq(a.cost, 1)
}

///|
test "rotate to fit one sheet without rotating the artwork" {
  let req = poster()
  let a = @moon-seam.plan({ ..req, w: 240, h: 180, rotate: true, }).unwrap()
  assert_true(a.rotated)
  assert_eq(a.pages, 1)
  assert_eq(a.pw, 297)
  assert_eq(a.ph, 210)
  assert_eq(a.x.offset, 18)
  assert_eq(a.y.offset, 5)
  assert_eq(a.cost, 0)
}

///|
test "equal page counts favor the orientation with fewer crossings" {
  let req = poster()
  let b : @moon-seam.Request = {
    ..req,
    w: 370,
    h: 190,
    boxes: [{ x: 180, y: 0, w: 10, h: 10, weight: 3, }],
  }
  let upright = @moon-seam.plan(b).unwrap()
  let best = @moon-seam.plan({ ..b, rotate: true, }).unwrap()
  assert_true(best.rotated)
  assert_eq(upright.pages, best.pages)
  assert_eq(upright.cost, 3)
  assert_eq(best.cost, 0)
  assert_eq(best.center_cost, 3)
}

///|
test "fewest sheets wins even with an avoidable crossing on more sheets" {
  let req : @moon-seam.Request = {
    w: 20,
    h: 5,
    pw: 10,
    ph: 7,
    margin: 0,
    overlap: 0,
    rotate: true,
    boxes: [{ x: 9, y: 0, w: 2, h: 1, weight: 1000, }],
  }
  let best = @moon-seam.plan(req).unwrap()
  let other = @moon-seam.plan({ ..req, pw: 7, ph: 10, rotate: false, }).unwrap()
  assert_eq(best.pages, 2)
  assert_eq(best.cost, 1000)
  assert_eq(other.pages, 3)
  assert_eq(other.cost, 0)
}

///|
test "centering breaks orientation ties before unrotated preference" {
  let req : @moon-seam.Request = {
    w: 5,
    h: 6,
    pw: 10,
    ph: 13,
    margin: 0,
    overlap: 2,
    rotate: true,
    boxes: [],
  }
  let a = @moon-seam.plan(req).unwrap()
  assert_true(a.rotated)
  assert_eq(a.center_distance2, 0)
  let b = @moon-seam.plan({ ..req, h: 5, }).unwrap()
  assert_false(b.rotated)
  assert_eq(b.center_distance2, 1)
}

///|
test "one sheet centers an image shorter than the overlap" {
  let a = @moon-seam.plan({
    w: 1,
    h: 1,
    pw: 2000,
    ph: 2000,
    margin: 0,
    overlap: 1999,
    rotate: true,
    boxes: [],
  }).unwrap()
  assert_eq(a.pages, 1)
  assert_eq(a.x.offset, 999)
  assert_eq(a.y.offset, 999)
  assert_eq(a.center_distance2, 2)
}

///|
test "a disallowed upright grid can still fit after rotation" {
  let req : @moon-seam.Request = {
    w: 401,
    h: 1,
    pw: 1,
    ph: 401,
    margin: 0,
    overlap: 0,
    rotate: false,
    boxes: [],
  }
  assert_eq(rejection(req), "PAGES")
  let a = @moon-seam.plan({ ..req, rotate: true, }).unwrap()
  assert_true(a.rotated)
  assert_eq(a.pages, 1)
}

///|
test "page and score limits remain exact" {
  let a = @moon-seam.plan({
    w: 400,
    h: 1,
    pw: 1,
    ph: 1,
    margin: 0,
    overlap: 0,
    rotate: false,
    boxes: Array::make(256, { x: 0, y: 0, w: 400, h: 1, weight: 1000, }),
  }).unwrap()
  assert_eq(a.pages, 400)
  assert_eq(a.x.seams2.length(), 399)
  assert_eq(a.cost, 102144000)
  assert_eq(a.center_cost, 102144000)
}

///|
test "reject oversized grids before multiplying dimensions" {
  let req = poster()
  assert_eq(
    rejection({
      ..req,
      w: 100000,
      h: 100000,
      pw: 1,
      ph: 1,
      margin: 0,
      overlap: 0,
    }),
    "PAGES",
  )
}

///|
test "invalid geometry is rejected before computing the grid" {
  let a = poster()
  assert_eq(rejection({ ..a, h: 0, }), "CANVAS")
  assert_eq(rejection({ ..a, w: 100001, }), "CANVAS")
  assert_eq(rejection({ ..a, ph: 2001, }), "PAPER")
  assert_eq(rejection({ ..a, pw: 0, }), "PAPER")
  assert_eq(rejection({ ..a, margin: -1, }), "MARGIN")
  assert_eq(rejection({ ..a, margin: 2147483647, }), "MARGIN")
  assert_eq(rejection({ ..a, margin: 105, }), "MARGIN")
  assert_eq(rejection({ ..a, overlap: 190, }), "OVERLAP")
  assert_eq(rejection({ ..a, overlap: -1, }), "OVERLAP")
}

///|
test "reject oversize and out-of-bounds rectangles even near integer limits" {
  let a = poster()
  let b = a.boxes[0]
  assert_eq(rejection({ ..a, boxes: Array::make(257, b), }), "BOXES")
  for
    invalid in [
      { ..b, w: 0, },
      { ..b, y: -1, },
      { ..b, x: 341, },
      { ..b, y: 141, },
      { ..b, x: 2147483647, },
      { ..b, h: 2147483647, },
      { ..b, weight: 0, },
      { ..b, weight: 1001, },
    ] {
    assert_eq(rejection({ ..a, boxes: [invalid], }), "BOX")
  }
}
