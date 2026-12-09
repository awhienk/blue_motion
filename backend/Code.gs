/**
 * ============================================================================
 * BiruMotion Studio — Backend Google Drive (100% $0 Serverless)
 * ============================================================================
 * Penyimpanan Terpusat di 1 Folder Google Drive Eksisting (DRIVE_FOLDER_ID):
 *   1. `birumotion_users.json`          — Registry akun Google + hak akses Admin/User/Pending/Blocked
 *   2. `birumotion_projects_index.json` — Indeks cepat daftar proyek lintas perangkat
 *   3. `proj_<id>.satset.json`          — File proyek lengkap (scene, kode s.*, foto, audio)
 *
 * PENGATURAN SCRIPT PROPERTIES (Project Settings → Script Properties):
 *   - DRIVE_FOLDER_ID   : (WAJIB) ID Folder Google Drive eksisting milik Anda
 *   - GOOGLE_CLIENT_ID  : (WAJIB) OAuth 2.0 Client ID Web (xxxxx.apps.googleusercontent.com)
 *   - ADMIN_EMAIL       : (WAJIB) Email Gmail utama Anda sebagai Super Admin pertama
 *
 * CARA DEPLOY:
 *   1. Buka https://script.google.com → New Project → tempel kode ini ke Code.gs
 *   2. Isi 3 Script Properties di atas
 *   3. Jalankan fungsi `setupDatabase()` sekali untuk verifikasi folder & membuat akun Admin
 *   4. Klik Deploy → New deployment → Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   5. Salin Web App URL ke .env (`VITE_DRIVE_BACKEND_URL`) atau menu Pengaturan aplikasi!
 * ============================================================================
 */

var TIMEZONE = 'Asia/Makassar';
var USERS_FILENAME = 'birumotion_users.json';
var INDEX_FILENAME = 'birumotion_projects_index.json';

function doGet(e) {
  return handleApiRequest(e);
}

function doPost(e) {
  return handleApiRequest(e);
}

function getSpreadsheetTimestamp(d) {
  return Utilities.formatDate(d || new Date(), TIMEZONE, 'dd/MM/yyyy HH:mm:ss');
}

function getAppDate(d) {
  return Utilities.formatDate(d || new Date(), TIMEZONE, 'dd/MM/yyyy');
}

/**
 * Mengambil folder Google Drive eksisting dari Script Properties.
 * ATURAN MUTLAK: Tidak pernah membuat folder baru secara otomatis.
 */
function getTargetDriveFolder() {
  var folderId = PropertiesService.getScriptProperties().getProperty('DRIVE_FOLDER_ID');
  if (!folderId || String(folderId).trim() === '') {
    throw new Error(
      'DRIVE_FOLDER_ID belum dikonfigurasi di Script Properties Google Apps Script. Silakan masukkan ID Folder Google Drive eksisting Anda.'
    );
  }
  return DriveApp.getFolderById(String(folderId).trim());
}

/**
 * Inisialisasi file JSON di dalam Folder Google Drive eksisting + registrasi Admin pertama.
 */
function setupDatabase() {
  var folder = getTargetDriveFolder();
  var adminEmail = String(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL') || '')
    .trim()
    .toLowerCase();

  var users = readJsonFile(folder, USERS_FILENAME, []);
  if (adminEmail) {
    var existing = users.filter(function (u) {
      return String(u.email || '').toLowerCase() === adminEmail;
    })[0];
    if (!existing) {
      users.push({
        id: 'usr_' + Utilities.getUuid().slice(0, 8),
        email: adminEmail,
        name: 'Admin Utama',
        picture: '',
        role: 'Admin',
        status: 'Approved',
        createdAt: getSpreadsheetTimestamp(),
        lastLoginAt: '-',
      });
      writeJsonFile(folder, USERS_FILENAME, users);
    }
  } else if (!findFileInFolder(folder, USERS_FILENAME)) {
    writeJsonFile(folder, USERS_FILENAME, users);
  }

  if (!findFileInFolder(folder, INDEX_FILENAME)) {
    writeJsonFile(folder, INDEX_FILENAME, []);
  }

  return {
    ok: true,
    message: 'Inisialisasi penyimpanan Google Drive BiruMotion berhasil!',
    folderName: folder.getName(),
    totalUsers: users.length,
    server_time: getSpreadsheetTimestamp(),
  };
}

function handleApiRequest(e) {
  var output = {};
  try {
    var payload = {};
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (err) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
      if (typeof payload.args === 'string') {
        try {
          payload.args = JSON.parse(payload.args);
        } catch (err2) {}
      }
    }

    var action = payload.action;
    var args = payload.args || [];
    if (!Array.isArray(args)) args = [args];

    if (!action || action === 'ping') {
      var folder = getTargetDriveFolder();
      return jsonOut({
        ok: true,
        message: 'BiruMotion Google Drive Backend Aktif & Siap!',
        folderName: folder.getName(),
        server_time: getSpreadsheetTimestamp(),
      });
    }

    var handlers = {
      setupDatabase: setupDatabase,
      verifyGoogleLogin: verifyGoogleLogin,
      checkMyStatus: checkMyStatus,
      listUsers: listUsers,
      preApproveUser: preApproveUser,
      updateUserAccess: updateUserAccess,
      deleteUser: deleteUser,
      listProjects: listProjects,
      getProjectDetail: getProjectDetail,
      saveProject: saveProject,
      deleteProject: deleteProject,
    };

    if (handlers[action] && typeof handlers[action] === 'function') {
      output = handlers[action].apply(null, args);
    } else {
      output = { ok: false, message: 'Action API tidak dikenal: ' + action };
    }
  } catch (err) {
    output = { ok: false, message: 'Kesalahan Server: ' + err.message };
  }

  return jsonOut(output);
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// ============================================================================
// GOOGLE DRIVE JSON FILE HELPERS
// ============================================================================

function findFileInFolder(folder, fileName) {
  var files = folder.getFilesByName(fileName);
  if (files.hasNext()) return files.next();
  return null;
}

function readJsonFile(folder, fileName, fallbackValue) {
  var file = findFileInFolder(folder, fileName);
  if (!file) return fallbackValue;
  try {
    var content = file.getBlob().getDataAsString('UTF-8');
    if (!content || !content.trim()) return fallbackValue;
    return JSON.parse(content);
  } catch (err) {
    return fallbackValue;
  }
}

function writeJsonFile(folder, fileName, dataObj) {
  var content = JSON.stringify(dataObj, null, 2);
  var existing = findFileInFolder(folder, fileName);
  if (existing) {
    existing.setContent(content);
    return existing.getId();
  }
  var created = folder.createFile(fileName, content, MimeType.PLAIN_TEXT);
  return created.getId();
}

function withScriptLock(fn) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(12000);
    return fn();
  } catch (err) {
    return { ok: false, message: 'Server Drive sedang sibuk, silakan coba beberapa saat lagi.' };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// VERIFIKASI GOOGLE ID TOKEN (SIGN IN WITH GOOGLE / GIS)
// ============================================================================

function verifyIdTokenWithGoogle(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('Token login Google tidak ditemukan.');
  }

  var url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken);
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    throw new Error('Token Google tidak valid atau sudah kedaluwarsa. Silakan login ulang.');
  }

  var claims = JSON.parse(res.getContentText());
  var expectedClientId = String(
    PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') || ''
  ).trim();

  if (expectedClientId && claims.aud !== expectedClientId) {
    throw new Error('Audience token Google tidak cocok dengan GOOGLE_CLIENT_ID aplikasi.');
  }
  if (claims.email_verified !== 'true' && claims.email_verified !== true) {
    throw new Error('Email Google belum terverifikasi.');
  }

  return {
    email: String(claims.email || '').trim().toLowerCase(),
    name: String(claims.name || claims.email || 'Pengguna Google').trim(),
    picture: String(claims.picture || '').trim(),
    sub: String(claims.sub || '').trim(),
  };
}

function ensureAdminSession(idToken) {
  var tokenUser = verifyIdTokenWithGoogle(idToken);
  var folder = getTargetDriveFolder();
  var users = readJsonFile(folder, USERS_FILENAME, []);
  var found = users.filter(function (u) {
    return String(u.email || '').toLowerCase() === tokenUser.email;
  })[0];

  if (!found || found.role !== 'Admin' || found.status !== 'Approved') {
    throw new Error('Akses ditolak. Hanya akun Admin yang dapat mengelola daftar pengguna.');
  }
  return { tokenUser: tokenUser, folder: folder, users: users, adminRecord: found };
}

function ensureApprovedSession(idToken) {
  var tokenUser = verifyIdTokenWithGoogle(idToken);
  var folder = getTargetDriveFolder();
  var users = readJsonFile(folder, USERS_FILENAME, []);
  var found = users.filter(function (u) {
    return String(u.email || '').toLowerCase() === tokenUser.email;
  })[0];

  if (!found || found.status !== 'Approved') {
    throw new Error('Akun Anda belum disetujui oleh Admin.');
  }
  return { tokenUser: tokenUser, folder: folder, userRecord: found };
}

// ============================================================================
// AUTH & ADMIN ALLOWLIST HANDLERS
// ============================================================================

function verifyGoogleLogin(idToken) {
  return withScriptLock(function () {
    var tokenUser = verifyIdTokenWithGoogle(idToken);
    var folder = getTargetDriveFolder();
    var users = readJsonFile(folder, USERS_FILENAME, []);
    var adminEmail = String(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL') || '')
      .trim()
      .toLowerCase();
    var now = getSpreadsheetTimestamp();

    var idx = -1;
    for (var i = 0; i < users.length; i++) {
      if (String(users[i].email || '').toLowerCase() === tokenUser.email) {
        idx = i;
        break;
      }
    }

    var record;
    if (idx === -1) {
      // Otomatis menjadi Admin Approved jika cocok dengan ADMIN_EMAIL atau merupakan user pertama
      var isFirstAdmin =
        (adminEmail && tokenUser.email === adminEmail) || (!adminEmail && users.length === 0);
      record = {
        id: 'usr_' + Utilities.getUuid().slice(0, 8),
        email: tokenUser.email,
        name: tokenUser.name,
        picture: tokenUser.picture,
        role: isFirstAdmin ? 'Admin' : 'User',
        status: isFirstAdmin ? 'Approved' : 'Pending',
        createdAt: now,
        lastLoginAt: now,
      };
      users.push(record);
    } else {
      record = users[idx];
      record.name = tokenUser.name || record.name;
      record.picture = tokenUser.picture || record.picture;
      record.lastLoginAt = now;
      if (adminEmail && tokenUser.email === adminEmail) {
        record.role = 'Admin';
        record.status = 'Approved';
      }
      users[idx] = record;
    }

    writeJsonFile(folder, USERS_FILENAME, users);

    var pendingCount = users.filter(function (u) {
      return u.status === 'Pending';
    }).length;

    return {
      ok: true,
      user: record,
      pendingCount: record.role === 'Admin' ? pendingCount : 0,
      message:
        record.status === 'Approved'
          ? 'Login berhasil! Selamat datang, ' + record.name
          : record.status === 'Pending'
          ? 'Akun Anda terdaftar dan menunggu persetujuan Admin.'
          : 'Akses akun Anda sedang dinonaktifkan oleh Admin.',
    };
  });
}

function checkMyStatus(idToken) {
  return verifyGoogleLogin(idToken);
}

function listUsers(idToken) {
  var ctx = ensureAdminSession(idToken);
  return {
    ok: true,
    users: ctx.users,
  };
}

function preApproveUser(idToken, email, name, role) {
  return withScriptLock(function () {
    var ctx = ensureAdminSession(idToken);
    var cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || cleanEmail.indexOf('@') === -1) {
      return { ok: false, message: 'Alamat email Google tidak valid.' };
    }
    var cleanRole = role === 'Admin' ? 'Admin' : 'User';
    var cleanName = String(name || cleanEmail.split('@')[0]).trim();
    var now = getSpreadsheetTimestamp();

    var idx = -1;
    for (var i = 0; i < ctx.users.length; i++) {
      if (String(ctx.users[i].email || '').toLowerCase() === cleanEmail) {
        idx = i;
        break;
      }
    }

    if (idx === -1) {
      ctx.users.push({
        id: 'usr_' + Utilities.getUuid().slice(0, 8),
        email: cleanEmail,
        name: cleanName,
        picture: '',
        role: cleanRole,
        status: 'Approved',
        createdAt: now,
        lastLoginAt: '-',
      });
    } else {
      ctx.users[idx].status = 'Approved';
      ctx.users[idx].role = cleanRole;
      if (cleanName) ctx.users[idx].name = cleanName;
    }

    writeJsonFile(ctx.folder, USERS_FILENAME, ctx.users);
    return {
      ok: true,
      users: ctx.users,
      message: 'Akun ' + cleanEmail + ' berhasil disetujui!',
    };
  });
}

function updateUserAccess(idToken, targetEmail, patch) {
  return withScriptLock(function () {
    var ctx = ensureAdminSession(idToken);
    var cleanTarget = String(targetEmail || '').trim().toLowerCase();
    var adminEmail = String(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL') || '')
      .trim()
      .toLowerCase();

    if (adminEmail && cleanTarget === adminEmail && patch && (patch.status === 'Blocked' || patch.role === 'User')) {
      return { ok: false, message: 'Admin Utama tidak dapat diblokir atau diturunkan hak aksesnya.' };
    }

    var updated = false;
    for (var i = 0; i < ctx.users.length; i++) {
      if (String(ctx.users[i].email || '').toLowerCase() === cleanTarget) {
        if (patch && (patch.status === 'Approved' || patch.status === 'Pending' || patch.status === 'Blocked')) {
          ctx.users[i].status = patch.status;
        }
        if (patch && (patch.role === 'Admin' || patch.role === 'User')) {
          ctx.users[i].role = patch.role;
        }
        updated = true;
        break;
      }
    }

    if (!updated) {
      return { ok: false, message: 'Akun tidak ditemukan di daftar pengguna.' };
    }

    writeJsonFile(ctx.folder, USERS_FILENAME, ctx.users);
    return {
      ok: true,
      users: ctx.users,
      message: 'Status akses untuk ' + cleanTarget + ' berhasil diperbarui.',
    };
  });
}

function deleteUser(idToken, targetEmail) {
  return withScriptLock(function () {
    var ctx = ensureAdminSession(idToken);
    var cleanTarget = String(targetEmail || '').trim().toLowerCase();
    if (cleanTarget === ctx.tokenUser.email) {
      return { ok: false, message: 'Anda tidak dapat menghapus akun Anda sendiri.' };
    }
    var next = ctx.users.filter(function (u) {
      return String(u.email || '').toLowerCase() !== cleanTarget;
    });
    writeJsonFile(ctx.folder, USERS_FILENAME, next);
    return {
      ok: true,
      users: next,
      message: 'Akun ' + cleanTarget + ' berhasil dihapus dari daftar.',
    };
  });
}

// ============================================================================
// GOOGLE DRIVE CLOUD PROJECT STORAGE HANDLERS
// ============================================================================

function listProjects(idToken) {
  var ctx = ensureApprovedSession(idToken);
  var index = readJsonFile(ctx.folder, INDEX_FILENAME, []);
  var myEmail = ctx.tokenUser.email;

  var mine = index.filter(function (item) {
    return String(item.ownerEmail || '').toLowerCase() === myEmail;
  });

  // Muat isi proyek lengkap dari file masing-masing di Drive (maks 20 proyek terbaru)
  var projects = [];
  mine.slice(0, 20).forEach(function (meta) {
    var fileName = 'proj_' + meta.id + '.satset.json';
    var data = readJsonFile(ctx.folder, fileName, null);
    if (data && Array.isArray(data.scenes)) {
      projects.push(data);
    }
  });

  return {
    ok: true,
    projects: projects,
    indexCount: mine.length,
  };
}

function getProjectDetail(idToken, projectId) {
  var ctx = ensureApprovedSession(idToken);
  var safeId = String(projectId || '').replace(/[^\w\-]/g, '');
  var fileName = 'proj_' + safeId + '.satset.json';
  var data = readJsonFile(ctx.folder, fileName, null);
  if (!data) {
    return { ok: false, message: 'Proyek tidak ditemukan di Google Drive.' };
  }
  if (
    data.ownerEmail &&
    String(data.ownerEmail).toLowerCase() !== ctx.tokenUser.email &&
    ctx.userRecord.role !== 'Admin'
  ) {
    return { ok: false, message: 'Anda tidak memiliki izin membuka proyek ini.' };
  }
  return { ok: true, project: data };
}

function saveProject(idToken, projectObj) {
  return withScriptLock(function () {
    var ctx = ensureApprovedSession(idToken);
    if (!projectObj || !projectObj.id) {
      return { ok: false, message: 'Data proyek tidak valid.' };
    }

    var safeId = String(projectObj.id).replace(/[^\w\-]/g, '');
    var fileName = 'proj_' + safeId + '.satset.json';
    var now = getSpreadsheetTimestamp();

    projectObj.ownerEmail = ctx.tokenUser.email;
    projectObj.updatedAt = now;
    projectObj.updatedTs = Date.now();

    var driveFileId = writeJsonFile(ctx.folder, fileName, projectObj);

    var index = readJsonFile(ctx.folder, INDEX_FILENAME, []);
    var meta = {
      id: safeId,
      ownerEmail: ctx.tokenUser.email,
      title: String(projectObj.title || 'Proyek Tanpa Judul'),
      styleId: String(projectObj.styleId || 'blueprint'),
      sceneCount: Array.isArray(projectObj.scenes) ? projectObj.scenes.length : 0,
      driveFileId: driveFileId,
      updatedAt: now,
      updatedTs: Date.now(),
    };

    var replaced = false;
    for (var i = 0; i < index.length; i++) {
      if (index[i].id === safeId) {
        index[i] = meta;
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      index.unshift(meta);
    }

    writeJsonFile(ctx.folder, INDEX_FILENAME, index);

    return {
      ok: true,
      driveFileId: driveFileId,
      savedAt: now,
      message: 'Proyek "' + meta.title + '" tersimpan ke Google Drive!',
    };
  });
}

function deleteProject(idToken, projectId) {
  return withScriptLock(function () {
    var ctx = ensureApprovedSession(idToken);
    var safeId = String(projectId || '').replace(/[^\w\-]/g, '');
    var fileName = 'proj_' + safeId + '.satset.json';

    var file = findFileInFolder(ctx.folder, fileName);
    if (file) {
      file.setTrashed(true);
    }

    var index = readJsonFile(ctx.folder, INDEX_FILENAME, []);
    var next = index.filter(function (item) {
      return item.id !== safeId;
    });
    writeJsonFile(ctx.folder, INDEX_FILENAME, next);

    return {
      ok: true,
      message: 'Proyek berhasil dihapus dari Google Drive.',
    };
  });
}
