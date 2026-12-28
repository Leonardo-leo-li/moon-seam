///|
test "zero trim allowance preserves every output field" {
  let input =
    #|{"w":350,"h":150,"pw":210,"ph":297,"margin":10,"overlap":10,"rotate":false,"boxes":[[170,40,10,10,7]]}
  assert_eq(@preview.plan_with_clearance(input, 0), @preview.plan(input))
  assert_eq(
    @preview.plan_with_clearance(input, 51),
    "{\"ok\":false,\"error\":\"CLEARANCE\"}",
  )
  let expanded =
    #|{"w":350,"h":150,"pw":210,"ph":297,"margin":10,"overlap":10,"rotate":false,"boxes":[[167,37,16,16,7]]}
  assert_eq(@preview.plan_with_clearance(input, 3), @preview.plan(expanded))
}

///|
test "return a numerical half millimetre coordinate and selected paper dimensions" {
  let input =
    #|{"w":375,"h":150,"pw":210,"ph":297,"margin":10,"overlap":5,"rotate":false,"boxes":[[187,0,1,150,9]]}
  let expected =
    #|{"ok":true,"rotated":false,"pw":210,"ph":297,"usableW":190,"usableH":277,"cols":2,"rows":1,"pages":2,"offsetX":0,"offsetY":63,"slackX":0,"slackY":127,"seamsX":[187.5],"seamsY":[],"cost":9,"centerCost":9,"centerDistance2":1}
  assert_eq(@preview.plan(input), expected)
}

///|
test "fractions cannot round to an integral measurement or weight" {
  let underflow =
    #|{"w":10,"h":2,"pw":3,"ph":5,"margin":1e-4000,"overlap":0,"rotate":true,"boxes":[]}
  let roundoff =
    #|{"w":10,"h":2,"pw":3,"ph":5,"margin":0,"overlap":0,"rotate":true,"boxes":[[0,0,1,1,1.00000000000000000001]]}
  for input in [underflow, roundoff] {
    assert_eq(@preview.plan(input), "{\"ok\":false,\"error\":\"SCHEMA\"}")
  }
}

///|
test "exact integral values can use decimal and exponent notation" {
  let scientific =
    #|{"w":100e-1,"h":2.0,"pw":0.3E+1,"ph":5,"margin":0.0e-2,"overlap":0,"rotate":true,"boxes":[[0,0,1,1,1.5000e1]]}
  let plain =
    #|{"w":10,"h":2,"pw":3,"ph":5,"margin":0,"overlap":0,"rotate":true,"boxes":[[0,0,1,1,15]]}
  let result = @preview.plan(scientific)
  assert_true(result.has_prefix("{\"ok\":true"))
  assert_eq(result, @preview.plan(plain))
}

///|
test "reject malformed, repeated or oversized input without echoing values" {
  for input in ["{private", "{\"w\":2,\"w\":3}", " ".repeat(65537)] {
    assert_eq(@preview.plan(input), "{\"ok\":false,\"error\":\"JSON\"}")
  }
}

///|
test "reject unexpected keys, fractional mm, invalid booleans and missing data" {
  for
    input in [
      "{}", "{\"w\":10,\"h\":1,\"pw\":2,\"ph\":3,\"margin\":0,\"overlap\":0,\"rotate\":true,\"boxes\":[],\"unit\":\"in\"}",
      "{\"w\":1.5,\"h\":1,\"pw\":2,\"ph\":3,\"margin\":0,\"overlap\":0,\"rotate\":false,\"boxes\":[]}",
      "{\"w\":1,\"h\":1,\"pw\":2,\"ph\":3,\"margin\":0,\"overlap\":0,\"rotate\":1,\"boxes\":[]}",
    ] {
    assert_eq(@preview.plan(input), "{\"ok\":false,\"error\":\"SCHEMA\"}")
  }
}

///|
test "reject malformed region tuples and forward the planner's errors" {
  let wrong =
    #|{"w":10,"h":2,"pw":3,"ph":5,"margin":0,"overlap":2,"rotate":true,"boxes":[[0,0,1,1]]}
  let invalid =
    #|{"w":10,"h":2,"pw":3,"ph":5,"margin":0,"overlap":3,"rotate":true,"boxes":[]}
  assert_eq(@preview.plan(wrong), "{\"ok\":false,\"error\":\"BOX\"}")
  assert_eq(@preview.plan(invalid), "{\"ok\":false,\"error\":\"OVERLAP\"}")
}
