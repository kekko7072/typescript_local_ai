//! Hands rust_local_ai_bridge requests to Node. The JavaScript API is in
//! `index.js`; everything else lives in the bridge, shared with the other
//! languages.

use napi::{
    bindgen_prelude::FnArgs,
    threadsafe_function::{ThreadsafeFunction, ThreadsafeFunctionCallMode},
    Error, Result, Status,
};
use napi_derive::napi;
use rust_local_ai_bridge::{Bridge, Event};
use serde_json::json;

type Callback = ThreadsafeFunction<
    FnArgs<(String, String)>,
    (),
    FnArgs<(String, String)>,
    Status,
    false,
>;

/// Starts a bridge request. `callback(kind, json)` receives any number of
/// `chunk`s, then one `done` or `error`.
#[napi]
pub fn call(request: String, callback: Callback) -> Result<()> {
    let bridge = Bridge::global().map_err(|error| Error::from_reason(error.message))?;
    bridge.call(&request, move |event| {
        let (kind, value) = match event {
            Event::Chunk(text) => ("chunk", json!(text)),
            Event::Done(value) => ("done", value),
            Event::Error(error) => ("error", json!(error)),
        };
        callback.call(
            FnArgs::from((kind.to_owned(), value.to_string())),
            ThreadsafeFunctionCallMode::NonBlocking,
        );
    });
    Ok(())
}
