use std::io::{Cursor, Read};
use tauri::ipc::{InvokeBody, Request};
const LIMIT: u64 = 4_000_000;

// Never extract or visit document paths. Return the main body for the editor's text-only parser.
fn read_word(bytes: &[u8]) -> Result<String, String> {
    if bytes.len() > 16_000_000 {
        return Err("Choose a DOCX under 16 MB.".into());
    }
    let mut archive =
        zip::ZipArchive::new(Cursor::new(bytes)).map_err(|_| "Choose a valid .docx document.")?;
    let member = archive
        .by_name("word/document.xml")
        .map_err(|_| "Document body missing.")?;
    if member.size() > LIMIT {
        return Err("Use a shorter Word document.".into());
    }
    let mut body = String::new();
    member
        .take(LIMIT + 1)
        .read_to_string(&mut body)
        .map_err(|_| "Choose a readable Word document.")?;
    if body.len() as u64 > LIMIT
        || body.to_ascii_uppercase().contains("<!DOCTYPE")
        || body.to_ascii_uppercase().contains("<!ENTITY")
    {
        return Err("Use a plain text copy of this document.".into());
    }
    Ok(body)
}

#[tauri::command]
pub fn word_body(request: Request<'_>) -> Result<String, String> {
    match request.body() {
        InvokeBody::Raw(bytes) => read_word(bytes),
        _ => Err("Choose a DOCX file.".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    fn word(body: &str) -> Vec<u8> {
        let mut zip = zip::ZipWriter::new(Cursor::new(vec![]));
        let option = zip::write::SimpleFileOptions::default()
            .compression_method(zip::CompressionMethod::Deflated);
        zip.start_file("word/header.xml", option).unwrap();
        zip.write_all(b"header").unwrap();
        zip.start_file("word/document.xml", option).unwrap();
        zip.write_all(body.as_bytes()).unwrap();
        zip.finish().unwrap().into_inner()
    }
    #[test]
    fn reads_only_the_bounded_document_body() {
        assert_eq!(
            read_word(&word("<document>Hello</document>")).unwrap(),
            "<document>Hello</document>"
        );
        assert!(read_word(&word("<!Entity test>")).is_err());
        assert!(read_word(&word(&"X".repeat(LIMIT as usize + 1))).is_err());
        assert!(read_word(b"broken").is_err());
    }
}
