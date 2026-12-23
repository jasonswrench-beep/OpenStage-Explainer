fn main() {
    // OpenStage Author reads this stamp from the signed program, without running it, to see that the two can work together.
    #[cfg(windows)]
    {
        println!("cargo:rerun-if-changed=author-bridge.json");
        println!("cargo:rerun-if-changed=author-bridge.rc");
        embed_resource::compile("author-bridge.rc", embed_resource::NONE)
            .manifest_required()
            .expect("Could not add the Author stamp");
    }
    tauri_build::build()
}
