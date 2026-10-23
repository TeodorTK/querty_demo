// Previne fereastra de consolă suplimentară pe Windows în build de release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tasteaza_lib::run()
}
