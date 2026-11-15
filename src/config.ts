// Google Apps Script Web App URL that saves RSVPs and Wishes to the Google Sheet.
// Paste the URL you get from Deploy → New deployment → Web app (it ends with /exec).
// See google-apps-script/Code.gs for the script and setup steps.
export const SHEETS_ENDPOINT = "https://script.google.com/macros/s/AKfycbzVKpH9Dc5brlE1ZXTfJxkM70Iq-ShuPL9NxOUgyJIx1jstisiaVI2AVIjZM71ioDPA/exec";

export const isEndpointConfigured = SHEETS_ENDPOINT.startsWith("https://script.google.com/");
