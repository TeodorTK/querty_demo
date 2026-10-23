// Toată logica aplicației rulează în frontend (React); partea nativă doar găzduiește fereastra.
// Istoricul și setările sunt salvate local (IndexedDB / localStorage în webview).

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("eroare la pornirea aplicației Tauri");
}
