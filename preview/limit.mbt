///|
/// Largest whole-mm clearance at which an optimized layout can still avoid
/// every protected interior. Each trial may reposition or rotate the grid.
/// -1 means no zero-cost layout. 50 means at least the search ceiling.
#export_name("clearance_limit")
pub fn clearance_limit(input : String, extra_pages : Int32) -> String {
  let request = match decode(input) {
    Ok(request) => request
    Err(code) => return failure(code)
  }
  if !is_integer(extra_pages) {
    return failure("BUDGET")
  }
  // Padding only grows boxes. It cannot change which layouts fit the
  // budget, or lower any layout's cost. Zero-cost clearances form a prefix.
  let mut low = -1
  let mut high = 51
  let mut sheets = Json::null()
  let mut next_cost = Json::null()
  while high - low > 1 {
    let mid = (low + high) / 2
    match @seam.plan_with_budget(request, mid, extra_pages) {
      Err(code) => return failure(code)
      Ok(layout) =>
        if layout.cost == 0 {
          low = mid
          sheets = @json.to_json(layout.pages)
        } else {
          high = mid
          next_cost = @json.to_json(layout.cost)
        }
    }
  }
  let out : Json = {
    "ok": true,
    "limitMm": @json.to_json(low),
    "pages": sheets,
    "nextCost": next_cost,
  }
  out.stringify()
}
