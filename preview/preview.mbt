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
fn decode(input : String) -> Result[@seam.Request, String] {
  if input.length() > 65536 {
    return Err("JSON")
  }
  let parsed = try @json.parse(input[:], reject_duplicate_keys=true) catch {
    _ => return Err("JSON")
  }
  guard parsed is Object(fields) && fields.length() == 8 else {
    return Err("SCHEMA")
  }
  let wire : WireInput = try @json.from_json(parsed) catch {
    _ => return Err("SCHEMA")
  }
  if wire.boxes.length() > 256 {
    return Err("BOXES")
  }
  let boxes : Array[@seam.Region] = []
  for item in wire.boxes {
    if item.length() != 5 {
      return Err("BOX")
    }
    boxes.push({ x: item[0], y: item[1], w: item[2], h: item[3], weight: item[4] })
  }
  Ok({
    w: wire.w, h: wire.h, pw: wire.pw, ph: wire.ph,
    margin: wire.margin, overlap: wire.overlap, rotate: wire.rotate, boxes,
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
  let request = match decode(input) {
    Ok(request) => request
    Err(code) => return failure(code)
  }
  let layout = match @seam.plan(request) {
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
