fn main() {
    napi_build::setup();
    // See rust_local_ai_bridge's build.rs: link args do not reach dependents.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
        println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/swift");
        // Otherwise the published binary records this machine's build path.
        println!("cargo:rustc-link-arg=-Wl,-install_name,@rpath/native.node");
    }
}
