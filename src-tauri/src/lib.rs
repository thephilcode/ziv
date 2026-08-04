use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_shell::ShellExt;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CompressionSettings {
    pub target_dpi: u32,
    pub jpeg_quality: u32,
    pub jbig2_scans: bool,
    pub png_optimization: bool,
    pub ocr_enabled: bool,
    pub ocr_language: String,
    pub ghostscript_optimization: bool,
    pub qpdf_linearize: bool,
    pub font_subsetting: bool,
}

#[derive(Debug, Serialize)]
pub struct ConversionResult {
    pub output_path: String,
    pub page_count: u32,
    pub file_size: u64,
}

#[derive(Debug, Serialize)]
pub struct CompressionResult {
    pub output_path: String,
    pub original_size: u64,
    pub compressed_size: u64,
    pub reduction_pct: f64,
}

fn output_path_for(input: &str, suffix: &str) -> PathBuf {
    let p = PathBuf::from(input);
    let stem = p.file_stem().and_then(|s| s.to_str()).unwrap_or("output");
    let parent = p.parent().unwrap_or_else(|| std::path::Path::new("."));
    parent.join(format!("{stem}_{suffix}.pdf"))
}

#[tauri::command]
pub async fn open_file_dialog(
    app: AppHandle,
    file_type: String,
) -> Result<Vec<String>, String> {
    let (label, extensions): (&str, &[&str]) = match file_type.as_str() {
        "pdf" => ("PDF files", &["pdf"]),
        "ebook" => ("Ebook files", &["epub", "mobi", "docx"]),
        _ => ("All files", &["pdf", "epub", "mobi", "docx"]),
    };

    let dialog = app
        .dialog()
        .file()
        .add_filter(label, extensions)
        .pick_files();

    let paths = dialog
        .await
        .map(|files| {
            files
                .into_iter()
                .filter_map(|f| f.into_path().ok())
                .map(|p| p.to_string_lossy().to_string())
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();

    Ok(paths)
}

#[tauri::command]
pub async fn convert_to_pdf(
    app: AppHandle,
    input_path: String,
) -> Result<ConversionResult, String> {
    let input = PathBuf::from(&input_path);
    if !input.exists() {
        return Err(format!("input file not found: {input_path}"));
    }

    let output = output_path_for(&input_path, "converted");
    let output_str = output.to_string_lossy().to_string();

    let result = app
        .shell()
        .command("pandoc")
        .args([&input_path, "-o", &output_str, "--pdf-engine=xelatex"])
        .output()
        .await
        .map_err(|e| format!("failed to invoke pandoc: {e}. is it installed and on PATH?"))?;

    if result.status.code() != Some(0) {
        return Err(format!(
            "pandoc failed (exit {:?}): {}",
            result.status.code(),
            String::from_utf8_lossy(&result.stderr)
        ));
    }

    let metadata = std::fs::metadata(&output)
        .map_err(|e| format!("converted file missing or unreadable: {e}"))?;

    Ok(ConversionResult {
        output_path: output_str,
        page_count: 0, // populated lazily when PDF is re-queued
        file_size: metadata.len(),
    })
}

#[tauri::command]
pub async fn compress_pdf(
    app: AppHandle,
    input_path: String,
    settings: CompressionSettings,
) -> Result<CompressionResult, String> {
    let input = PathBuf::from(&input_path);
    if !input.exists() {
        return Err(format!("input file not found: {input_path}"));
    }

    let original_size = std::fs::metadata(&input)
        .map_err(|e| format!("cannot read input size: {e}"))?
        .len();

    let gs_output = output_path_for(&input_path, "gs");
    let gs_output_str = gs_output.to_string_lossy().to_string();

    let pdf_settings = if settings.ghostscript_optimization {
        "/ebook"
    } else {
        "/printer"
    };

    let mut gs_arg_strings: Vec<String> = vec![
        format!("-sDEVICE=pdfwrite"),
        format!("-dPDFSETTINGS={pdf_settings}"),
        "-dCompatibilityLevel=1.7".into(),
        "-dNOPAUSE".into(),
        "-dQUIET".into(),
        "-dBATCH".into(),
        format!("-sOutputFile={gs_output_str}"),
        input_path.clone(),
    ];

    if settings.font_subsetting {
        gs_arg_strings.push("-dSubsetFonts=true".into());
    }
    if settings.target_dpi > 0 {
        gs_arg_strings.push("-dDownsampleColorImages=true".into());
        gs_arg_strings.push(format!("-dColorImageResolution={}", settings.target_dpi));
        gs_arg_strings.push(format!(
            "-dJPEGQ={}",
            settings.jpeg_quality.clamp(1, 100)
        ));
    }

    let mut gs_arg_refs: Vec<&str> = gs_arg_strings.iter().map(String::as_str).collect();

    let gs_result = app
        .shell()
        .command("gs")
        .args(gs_arg_refs)
        .output()
        .await
        .map_err(|e| format!("failed to invoke ghostscript: {e}. is `gs` on PATH?"))?;

    if gs_result.status.code() != Some(0) {
        return Err(format!(
            "ghostscript failed (exit {:?}): {}",
            gs_result.status.code(),
            String::from_utf8_lossy(&gs_result.stderr)
        ));
    }

    let final_output = output_path_for(&input_path, "compressed");
    let final_str = final_output.to_string_lossy().to_string();

    let mut qpdf_arg_strings: Vec<String> = vec!["--object-streams=generate".into()];
    if settings.qpdf_linearize {
        qpdf_arg_strings.push("--linearize".into());
    }
    qpdf_arg_strings.push(gs_output_str.clone());
    qpdf_arg_strings.push(final_str.clone());

    let mut qpdf_arg_refs: Vec<&str> = qpdf_arg_strings.iter().map(String::as_str).collect();

    let qpdf_result = app
        .shell()
        .command("qpdf")
        .args(qpdf_arg_refs)
        .output()
        .await
        .map_err(|e| format!("failed to invoke qpdf: {e}. is it on PATH?"))?;

    if qpdf_result.status.code() != Some(0) {
        let _ = std::fs::remove_file(&gs_output);
        return Err(format!(
            "qpdf failed (exit {:?}): {}",
            qpdf_result.status.code(),
            String::from_utf8_lossy(&qpdf_result.stderr)
        ));
    }

    let final_pdf = if settings.ocr_enabled {
        let ocr_output = output_path_for(&input_path, "ocr");
        let ocr_str = ocr_output.to_string_lossy().to_string();

        let ocr_args: Vec<&str> = vec![
            "--language",
            &settings.ocr_language,
            "-l",
            &settings.ocr_language,
            &final_str,
            &ocr_str,
        ];

        let ocr_result = app
            .shell()
            .command("ocrmypdf")
            .args(ocr_args)
            .output()
            .await
            .map_err(|e| format!("failed to invoke ocrmypdf: {e}. is it on PATH?"))?;

        if ocr_result.status.code() != Some(0) {
            let _ = std::fs::remove_file(&ocr_output);
            return Err(format!(
                "ocrmypdf failed (exit {:?}): {}",
                ocr_result.status.code(),
                String::from_utf8_lossy(&ocr_result.stderr)
            ));
        }
        let _ = std::fs::remove_file(&final_output);
        let _ = std::fs::remove_file(&gs_output);
        ocr_output
    } else {
        let _ = std::fs::remove_file(&gs_output);
        final_output
    };

    let compressed_size = std::fs::metadata(&final_pdf)
        .map_err(|e| format!("cannot read final size: {e}"))?
        .len();

    let reduction_pct = if original_size > 0 {
        ((original_size as f64 - compressed_size as f64) / original_size as f64) * 100.0
    } else {
        0.0
    };

    Ok(CompressionResult {
        output_path: final_pdf.to_string_lossy().to_string(),
        original_size,
        compressed_size,
        reduction_pct,
    })
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            open_file_dialog,
            convert_to_pdf,
            compress_pdf,
        ])
        .setup(|app| {
            #[cfg(debug_assertions)]
            {
                use tauri::Manager;
                let window = app.get_webview_window("main").unwrap();
                window.open_devtools();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
