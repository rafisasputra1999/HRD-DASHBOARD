const SHEET_NAME = "Employees";
const ID_HEADER = "EmployeeID";

// Nilai default untuk kolom yang tidak dikirim dari dashboard
const DEFAULTS = {
  TerminationDate: "",
  ManagerID: "",
  PerformanceRating: 3,
  Status: "Active"
};

function getSheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Sheet "' + SHEET_NAME + '" tidak ditemukan');
  return sheet;
}

// 1. BACA DATA KARYAWAN (GET)
function doGet(e) {
  try {
    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(h => String(h).trim());
    const tz = Session.getScriptTimeZone();

    const employees = values.slice(1)
      .filter(row => row.some(cell => cell !== ""))
      .map(row => {
        const obj = {};
        headers.forEach((header, i) => {
          const v = row[i];
          obj[header] = v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd") : v;
        });
        return obj;
      });

    return responseJSON({ status: "success", total: employees.length, data: employees });
  } catch (err) {
    return responseJSON({ status: "error", message: err.message });
  }
}

// 2. INPUT & HAPUS DATA KARYAWAN (POST)
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const payload = JSON.parse(e.postData.contents);
    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(h => String(h).trim());
    const idCol = headers.indexOf(ID_HEADER);
    if (idCol === -1) throw new Error('Kolom "' + ID_HEADER + '" tidak ada di header sheet');

    // TAMBAH DATA BARU
    if (payload.action === "create") {
      const id = String(payload.EmployeeID || "").trim();
      if (!id) throw new Error("EmployeeID wajib diisi");

      const exists = values.slice(1).some(row => String(row[idCol]).trim() === id);
      if (exists) return responseJSON({ status: "error", message: "EmployeeID " + id + " sudah ada" });

      // Urutan kolom mengikuti header di sheet, jadi aman kalau kolom berubah
      const row = headers.map(h => {
        if (payload[h] !== undefined && payload[h] !== "") return payload[h];
        return DEFAULTS[h] !== undefined ? DEFAULTS[h] : "";
      });
      sheet.appendRow(row);
      return responseJSON({ status: "success", message: "Karyawan " + id + " berhasil ditambahkan" });
    }

    // UPDATE STATUS (+ tanggal terminasi) BERDASARKAN EmployeeID
    if (payload.action === "update") {
      const id = String(payload.EmployeeID || "").trim();
      const status = String(payload.Status || "").trim();
      if (status !== "Active" && status !== "Terminated") throw new Error('Status harus "Active" atau "Terminated"');

      const statusCol = headers.indexOf("Status");
      const termCol = headers.indexOf("TerminationDate");
      const hireCol = headers.indexOf("HireDate");
      if (statusCol === -1 || termCol === -1) throw new Error('Kolom "Status" dan "TerminationDate" harus ada di header sheet');

      let termDate = "";
      if (status === "Terminated") {
        termDate = parseDate_(payload.TerminationDate);
        if (!termDate) throw new Error("Tanggal terminasi wajib diisi (format yyyy-MM-dd)");
      }

      for (let i = 1; i < values.length; i++) {
        if (String(values[i][idCol]).trim() !== id) continue;
        const hire = hireCol > -1 ? values[i][hireCol] : null;
        if (termDate && hire instanceof Date && termDate < hire) {
          throw new Error("Tanggal terminasi tidak boleh sebelum tanggal masuk");
        }
        sheet.getRange(i + 1, statusCol + 1).setValue(status);
        const termCell = sheet.getRange(i + 1, termCol + 1);
        if (termDate) termCell.setValue(termDate).setNumberFormat("yyyy-mm-dd");
        else termCell.clearContent();
        return responseJSON({ status: "success", message: "Status " + id + " diubah menjadi " + status });
      }
      return responseJSON({ status: "error", message: "EmployeeID " + id + " tidak ditemukan" });
    }

    // HAPUS DATA BERDASARKAN EmployeeID (contoh: "PNR-1001")
    if (payload.action === "delete") {
      const id = String(payload.EmployeeID || "").trim();
      for (let i = values.length - 1; i >= 1; i--) {
        if (String(values[i][idCol]).trim() === id) {
          sheet.deleteRow(i + 1);
          return responseJSON({ status: "success", message: "Data " + id + " berhasil dihapus" });
        }
      }
      return responseJSON({ status: "error", message: "EmployeeID " + id + " tidak ditemukan" });
    }

    return responseJSON({ status: "error", message: "Action tidak dikenali: " + payload.action });
  } catch (err) {
    return responseJSON({ status: "error", message: err.message });
  } finally {
    lock.releaseLock();
  }
}

// "yyyy-MM-dd" -> Date (zona waktu script); null kalau format salah
function parseDate_(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ""));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

function responseJSON(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
