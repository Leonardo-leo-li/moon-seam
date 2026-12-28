///|
fn mountain() -> @moon-seam.Request {
  {
    w: 480,
    h: 330,
    pw: 210,
    ph: 297,
    margin: 10,
    overlap: 10,
    rotate: true,
    boxes: [
      { x: 215, y: 43, w: 50, h: 50, weight: 8, },
      { x: 36, y: 153, w: 126, h: 24, weight: 5, },
    ],
  }
}

///|
test "two extra sheets avoid the sun when one cannot" {
  let req = mountain()
  let original = @moon-seam.plan_with_clearance(req, 8).unwrap()
  let five = @moon-seam.plan_with_budget(req, 8, 1).unwrap()
  let six = @moon-seam.plan_with_budget(req, 8, 2).unwrap()
  assert_true(original.rotated)
  assert_eq(original.pages, 4)
  assert_eq(original.cost, 8)
  assert_eq(original.x.seams2, [480])
  assert_eq(five.pages, 4)
  assert_eq(five.cost, 8)
  assert_eq(six.pages, 6)
  assert_false(six.rotated)
  assert_eq(six.x.count, 3)
  assert_eq(six.y.count, 2)
  assert_eq(six.x.offset, 15)
  assert_eq(six.y.offset, 87)
  assert_eq(six.x.seams2, [340, 700])
  assert_eq(six.y.seams2, [370])
  assert_eq(six.center_cost, 10)
  assert_eq(six.cost, 0)
}

///|
test "fixed landscape paper really adds a column and keeps both edges useful" {
  let input = mountain()
  let req : @moon-seam.Request = { ..input, pw: 297, ph: 210, rotate: false, }
  let six = @moon-seam.plan_with_budget(req, 8, 2).unwrap()
  assert_false(six.rotated)
  assert_eq(six.pages, 6)
  assert_eq(six.x.seams2, [340, 874])
  assert_eq(six.x.slack, 331)
  assert_eq(six.x.offset, 102)
  assert_true(six.x.slack - six.x.offset < six.x.step)
  assert_eq(six.cost, 0)
}

///|
test "one extra row and column can both be necessary" {
  let req : @moon-seam.Request = {
    w: 20,
    h: 20,
    pw: 10,
    ph: 10,
    margin: 0,
    overlap: 0,
    rotate: false,
    boxes: [{ x: 9, y: 9, w: 2, h: 2, weight: 8, }],
  }
  let four = @moon-seam.plan_with_budget(req, 0, 1).unwrap()
  let six = @moon-seam.plan_with_budget(req, 0, 4).unwrap()
  let nine = @moon-seam.plan_with_budget(req, 0, 5).unwrap()
  assert_eq(four.pages, 4)
  assert_eq(four.cost, 16)
  assert_eq(six.pages, 6)
  assert_eq(six.cost, 8)
  assert_eq(six.x.count, 2)
  assert_eq(six.y.count, 3)
  assert_eq(nine.pages, 9)
  assert_eq(nine.cost, 0)
  assert_eq(nine.x.seams2, [10, 30])
  assert_eq(nine.y.seams2, [10, 30])
}

///|
test "only spend extra sheets for a strict reduction in crossings" {
  let req = mountain()
  let plan = @moon-seam.plan_with_budget(req, 0, 20).unwrap()
  assert_eq(plan.pages, 4)
  assert_eq(plan.cost, 0)
  let unavoidable : @moon-seam.Request = {
    ..req,
    boxes: [{ x: 0, y: 0, w: 480, h: 330, weight: 11, }],
  }
  let paid = @moon-seam.plan_with_budget(unavoidable, 0, 20).unwrap()
  assert_eq(paid.pages, 4)
  assert_eq(paid.cost, 22)
}

///|
test "cap is absolute even when one extra sheet would avoid every crossing" {
  let req : @moon-seam.Request = {
    w: 4000,
    h: 1,
    pw: 10,
    ph: 1,
    margin: 0,
    overlap: 0,
    rotate: false,
    boxes: [{ x: 9, y: 0, w: 2, h: 1, weight: 1, }],
  }
  let limited = @moon-seam.plan_with_budget(req, 0, 20).unwrap()
  assert_eq(limited.pages, 400)
  assert_eq(limited.cost, 1)
  let permitted = @moon-seam.plan_with_budget({ ..req, w: 3990, }, 0, 1).unwrap()
  assert_eq(permitted.pages, 400)
  assert_eq(permitted.cost, 0)
  assert_true(
    @moon-seam.plan_with_budget({ ..req, w: 4001, }, 0, 20) is Err("PAGES"),
  )
}

///|
test "edge slack must stay below a full step even on tiny grids" {
  let req : @moon-seam.Request = {
    w: 11,
    h: 3,
    pw: 10,
    ph: 10,
    margin: 0,
    overlap: 9,
    rotate: true,
    boxes: [{ x: 5, y: 0, w: 1, h: 2, weight: 2, }],
  }
  let best = @moon-seam.plan_with_budget(req, 0, 20).unwrap()
  assert_eq(best.pages, 2)
  assert_eq(best.x.seams2, [11])
  assert_eq(best.x.offset, 0)
  assert_eq(best.cost, 2)
}

///|
test "invalid sheet budgets cannot bypass input checks" {
  let req = mountain()
  for budget in [-1, 21, 2147483647] {
    assert_true(@moon-seam.plan_with_budget(req, 0, budget) is Err("BUDGET"))
  }
  assert_true(@moon-seam.plan_with_budget(req, 51, 2) is Err("CLEARANCE"))
  assert_true(
    @moon-seam.plan_with_budget({ ..req, w: 0, }, 0, 2) is Err("CANVAS"),
  )
}
