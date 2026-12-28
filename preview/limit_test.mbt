///|
test "maximum zero-cost clearance changes with the sheet budget" {
  let raw =
    #|{"w":480,"h":330,"pw":210,"ph":297,"margin":10,"overlap":10,"rotate":true,"boxes":[[215,43,50,50,8],[36,153,126,24,5]]}
  let four =
    #|{"ok":true,"limitMm":7,"pages":4,"nextCost":8}
  let six =
    #|{"ok":true,"limitMm":23,"pages":6,"nextCost":5}
  assert_eq(@preview.clearance_limit(raw, 0), four)
  assert_eq(@preview.clearance_limit(raw, 1), four)
  assert_eq(@preview.clearance_limit(raw, 2), six)
  assert_eq(
    @preview.clearance_limit(raw, 21),
    "{\"ok\":false,\"error\":\"BUDGET\"}",
  )
  assert_eq(@preview.clearance_limit("{}", 0), @preview.plan("{}"))
}

///|
test "no feasible clearance differs from reaching the search ceiling" {
  let blocked =
    #|{"w":350,"h":227,"pw":210,"ph":297,"margin":10,"overlap":10,"rotate":false,"boxes":[[0,0,350,227,7]]}
  let single =
    #|{"w":180,"h":227,"pw":210,"ph":297,"margin":10,"overlap":10,"rotate":false,"boxes":[[0,0,180,227,7]]}
  let none =
    #|{"ok":true,"limitMm":-1,"pages":null,"nextCost":7}
  let top =
    #|{"ok":true,"limitMm":50,"pages":1,"nextCost":null}
  assert_eq(@preview.clearance_limit(blocked, 0), none)
  assert_eq(@preview.clearance_limit(single, 0), top)
}

///|
test "a join may touch a boundary but one more millimetre can cross it" {
  let raw =
    #|{"w":350,"h":227,"pw":210,"ph":297,"margin":10,"overlap":10,"rotate":false,"boxes":[[170,106,10,15,7]]}
  let expected =
    #|{"ok":true,"limitMm":5,"pages":2,"nextCost":7}
  assert_eq(@preview.clearance_limit(raw, 0), expected)
}
