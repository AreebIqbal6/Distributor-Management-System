

export const ensureBackupFolder = async (basePath: string, isSecondary: boolean = false) => {
  // 1. If we are on the Web (Vercel/Chrome), we cannot manipulate native file systems silently.
  if (!('__TAURI_INTERNALS__' in window) && !('__TAURI__' in window)) {
    return true; 
  }

  if (!basePath || basePath.trim() === '') {
    return false;
  }

  try {
    const cleanPath = basePath.trim();
    const { exists, mkdir } = await import('@tauri-apps/plugin-fs');
    
    // 2. Check if the parent path exists (e.g., D:\ or E:\Backups)
    const baseExists = await exists(cleanPath);
    if (!baseExists) {
      console.warn(`[Backup Validator] Base path does not exist: ${cleanPath}`);
      return false;
    }

    // 3. Define the mandatory subfolder
    const dmsPath = `${cleanPath}\\DMS BACKUP`;
    
    // 4. Check if DMS BACKUP exists. If not, forcefully create it.
    const dmsExists = await exists(dmsPath);
    if (!dmsExists) {
      console.log(`[Backup Validator] Creating missing directory: ${dmsPath}`);
      await mkdir(dmsPath, { recursive: true });
    }

    return dmsPath; 
  } catch (err) {
    console.error(`[Backup Validator] Critical failure creating folder at ${basePath}:`, err);
    return null; // Return null on failure so the manager knows to abort
  }
};
