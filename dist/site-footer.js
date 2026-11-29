const footerYear = String(new Date().getFullYear());
for (const year of document.querySelectorAll('time[data-footer-year]')) {
  year.textContent = footerYear;
  year.dateTime = footerYear;
}
