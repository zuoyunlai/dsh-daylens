using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using Microsoft.Win32;

namespace DayLensSetup
{
    internal static class Program
    {
        private const string AppName = "DayLens";
        private const string AppVersion = "0.2.0";
        private const string Publisher = "zuoyunlai";

        private static int Main(string[] args)
        {
            bool silent = false;
            bool uninstall = false;
            bool skipDsh = false;
            foreach (string raw in args)
            {
                string a = (raw ?? string.Empty).Trim().ToLowerInvariant();
                if (a == "/s" || a == "-s" || a == "/silent" || a == "-silent" || a == "/quiet" || a == "/verysilent" || a == "-quiet") silent = true;
                if (a == "/uninstall" || a == "-uninstall" || a == "/u") uninstall = true;
                if (a == "/nodsh" || a == "-nodsh" || a == "/skip-dsh") skipDsh = true;
            }

            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string installDir = Path.Combine(Path.Combine(local, "Programs"), AppName);

            try
            {
                if (uninstall)
                {
                    DoUninstall(installDir, skipDsh);
                    return 0;
                }
                DoInstall(installDir, silent, skipDsh);
                return 0;
            }
            catch (Exception ex)
            {
                try
                {
                    string log = Path.Combine(Path.GetTempPath(), "daylens-setup-error.log");
                    File.AppendAllText(log, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " " + ex.ToString() + Environment.NewLine, Encoding.UTF8);
                }
                catch { }
                return 1;
            }
        }

        private static void DoInstall(string installDir, bool silent, bool skipDsh)
        {
            Directory.CreateDirectory(installDir);
            ExtractPayload(installDir);

            string exePath = Assembly.GetExecutingAssembly().Location;
            string uninstaller = Path.Combine(installDir, "uninstall.exe");
            if (!string.Equals(Path.GetFullPath(exePath), Path.GetFullPath(uninstaller), StringComparison.OrdinalIgnoreCase))
                File.Copy(exePath, uninstaller, true);

            string sizeKb = "0";
            try
            {
                long total = 0;
                foreach (string f in Directory.GetFiles(installDir, "*", SearchOption.AllDirectories))
                {
                    if (!string.Equals(Path.GetFullPath(f), Path.GetFullPath(uninstaller), StringComparison.OrdinalIgnoreCase))
                        total += new FileInfo(f).Length;
                }
                sizeKb = (total / 1024).ToString();
            }
            catch { }

            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\DayLens"))
            {
                key.SetValue("DisplayName", AppName, RegistryValueKind.String);
                key.SetValue("DisplayVersion", AppVersion, RegistryValueKind.String);
                key.SetValue("Publisher", Publisher, RegistryValueKind.String);
                key.SetValue("InstallLocation", installDir, RegistryValueKind.String);
                key.SetValue("UninstallString", "\"" + uninstaller + "\" /uninstall", RegistryValueKind.String);
                key.SetValue("QuietUninstallString", "\"" + uninstaller + "\" /uninstall /S", RegistryValueKind.String);
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                key.SetValue("EstimatedSize", sizeKb, RegistryValueKind.String);
                key.SetValue("InstallDate", DateTime.Now.ToString("yyyyMMdd"), RegistryValueKind.String);
                key.SetValue("URLInfoAbout", "https://github.com/zuoyunlai/dsh-daylens", RegistryValueKind.String);
                key.SetValue("URLUpdateInfo", "https://github.com/zuoyunlai/dsh-daylens/releases", RegistryValueKind.String);
            }

            string status = "not attempted";
            if (!skipDsh) status = TryRegisterWithDsh(installDir);
            try
            {
                File.WriteAllText(Path.Combine(installDir, "install-status.txt"),
                    "DayLens " + AppVersion + Environment.NewLine +
                    "InstallDir: " + installDir + Environment.NewLine +
                    "DSH registration: " + status + Environment.NewLine +
                    "If a DeepSeek Harness plugin is not active, run: dsh plugin add \"" + installDir + "\"" + Environment.NewLine,
                    Encoding.UTF8);
            }
            catch { }

            if (!silent)
            {
                try
                {
                    string msg = "DayLens " + AppVersion + " installed." + Environment.NewLine + Environment.NewLine +
                        "Install folder: " + installDir + Environment.NewLine +
                        "DSH registration: " + status + Environment.NewLine + Environment.NewLine +
                        "If DeepSeek Harness is running, restart it to load the plugin.";
                    System.Windows.Forms.MessageBox.Show(msg, "DayLens", System.Windows.Forms.MessageBoxButtons.OK, System.Windows.Forms.MessageBoxIcon.Information);
                }
                catch { }
            }
        }

        private static void ExtractPayload(string installDir)
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            using (Stream stream = asm.GetManifestResourceStream("payload.zip"))
            {
                if (stream == null) throw new InvalidOperationException("Embedded payload.zip was not found.");
                string root = Path.GetFullPath(installDir);
                if (!root.EndsWith(Path.DirectorySeparatorChar.ToString())) root += Path.DirectorySeparatorChar;
                using (ZipArchive zip = new ZipArchive(stream, ZipArchiveMode.Read))
                {
                    foreach (ZipArchiveEntry entry in zip.Entries)
                    {
                        string rel = entry.FullName.Replace('/', Path.DirectorySeparatorChar);
                        string dest = Path.GetFullPath(Path.Combine(installDir, rel));
                        if (!dest.StartsWith(root, StringComparison.OrdinalIgnoreCase)) throw new InvalidOperationException("Invalid archive entry: " + entry.FullName);
                        if (entry.FullName.EndsWith("/") || entry.FullName.EndsWith("\\"))
                        {
                            Directory.CreateDirectory(dest);
                        }
                        else
                        {
                            Directory.CreateDirectory(Path.GetDirectoryName(dest));
                            entry.ExtractToFile(dest, true);
                        }
                    }
                }
            }
        }

        private static void DoUninstall(string installDir, bool skipDsh)
        {
            try { Registry.CurrentUser.DeleteSubKeyTree(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\DayLens", false); } catch { }
            if (!skipDsh) TryUnregisterFromDsh(installDir);

            string exePath = Assembly.GetExecutingAssembly().Location;
            string runningDir = Path.GetFullPath(Path.GetDirectoryName(exePath));
            string target = Path.GetFullPath(installDir);
            if (!string.Equals(runningDir.TrimEnd(Path.DirectorySeparatorChar), target.TrimEnd(Path.DirectorySeparatorChar), StringComparison.OrdinalIgnoreCase))
            {
                try { if (Directory.Exists(target)) Directory.Delete(target, true); } catch { }
                return;
            }

            // Remove everything except the running uninstaller; then schedule removal of the folder.
            try
            {
                foreach (string file in Directory.GetFiles(target, "*", SearchOption.AllDirectories))
                {
                    if (!string.Equals(Path.GetFullPath(file), Path.GetFullPath(exePath), StringComparison.OrdinalIgnoreCase))
                    {
                        try { File.Delete(file); } catch { }
                    }
                }
            }
            catch { }

            string safeDir = target.Replace("\"", "");
            ProcessStartInfo psi = new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & rmdir /s /q \"" + safeDir + "\"");
            psi.UseShellExecute = true;
            psi.WindowStyle = ProcessWindowStyle.Hidden;
            try { Process.Start(psi); } catch { }
        }

        private static string FindDshExecutable()
        {
            string[] names = new string[] { "dsh.cmd", "dsh.exe", "dsh.bat", "dsh" };
            string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? string.Empty;
            foreach (string rawDir in pathEnv.Split(';'))
            {
                string dir = rawDir.Trim().Trim('"');
                if (dir.Length == 0) continue;
                foreach (string n in names)
                {
                    try
                    {
                        string candidate = Path.Combine(dir, n);
                        if (File.Exists(candidate)) return candidate;
                    }
                    catch { }
                }
            }

            // Look in common per-user / machine install locations for the bundled DSH CLI.
            List<string> roots = new List<string>();
            try
            {
                roots.Add(Path.Combine(Path.Combine(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs"), "DeepSeek Harness")));
            }
            catch { }
            try { roots.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "DeepSeek Harness")); } catch { }
            try { roots.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "DeepSeek Harness")); } catch { }

            // Also inspect uninstall entries whose display name mentions DeepSeek Harness.
            try
            {
                RegistryKey[] hives = new RegistryKey[] { Registry.CurrentUser, Registry.LocalMachine };
                foreach (RegistryKey hive in hives)
                {
                    using (RegistryKey uninstallRoot = hive.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall"))
                    {
                        if (uninstallRoot == null) continue;
                        foreach (string sub in uninstallRoot.GetSubKeyNames())
                        {
                            try
                            {
                                using (RegistryKey subKey = uninstallRoot.OpenSubKey(sub))
                                {
                                    if (subKey == null) continue;
                                    string display = Convert.ToString(subKey.GetValue("DisplayName") ?? string.Empty);
                                    if (display.IndexOf("DeepSeek Harness", StringComparison.OrdinalIgnoreCase) < 0) continue;
                                    string loc = Convert.ToString(subKey.GetValue("InstallLocation") ?? string.Empty);
                                    if (!string.IsNullOrEmpty(loc)) roots.Add(loc.Trim().Trim('"'));
                                }
                            }
                            catch { }
                        }
                    }
                }
            }
            catch { }

            foreach (string root in roots)
            {
                if (string.IsNullOrEmpty(root)) continue;
                foreach (string n in names)
                {
                    try
                    {
                        string candidate = Path.Combine(root, "resources\\runtime\\cli\\bin\\" + n);
                        if (File.Exists(candidate)) return candidate;
                    }
                    catch { }
                }
            }
            return null;
        }

        private static List<string> FindDshProfiles()
        {
            List<string> profiles = new List<string>();
            try
            {
                string home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
                string profilesDir = Path.Combine(Path.Combine(home, ".dsh"), "profiles");
                if (!Directory.Exists(profilesDir)) return profiles;
                foreach (string d in Directory.GetDirectories(profilesDir))
                {
                    if (File.Exists(Path.Combine(d, "package.json"))) profiles.Add(Path.GetFileName(d));
                }
            }
            catch { }
            profiles.Sort(StringComparer.OrdinalIgnoreCase);
            // Prefer the desktop profile, then web, then the rest.
            List<string> ordered = new List<string>();
            foreach (string pref in new string[] { "desktop", "web" })
                foreach (string p in profiles)
                    if (string.Equals(p, pref, StringComparison.OrdinalIgnoreCase) && !ordered.Contains(p)) ordered.Add(p);
            foreach (string p in profiles) if (!ordered.Contains(p)) ordered.Add(p);
            return ordered;
        }

        private static string RunDshPluginCommand(string dsh, string profile, string verb, string package)
        {
            string args = "/c \"\"" + dsh.Replace("\"", "") + "\" plugin --profile " + profile + " " + verb + " \"" + package.Replace("\"", "") + "\"\"";
            ProcessStartInfo psi = new ProcessStartInfo("cmd.exe", args);
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            psi.RedirectStandardOutput = true;
            psi.RedirectStandardError = true;
            psi.WorkingDirectory = Path.GetDirectoryName(dsh) ?? Environment.CurrentDirectory;
            using (Process p = new Process())
            {
                p.StartInfo = psi;
                p.Start();
                string stdout = p.StandardOutput.ReadToEnd();
                string stderr = p.StandardError.ReadToEnd();
                if (!p.WaitForExit(120000))
                {
                    try { p.Kill(); } catch { }
                    return "timeout running dsh plugin " + verb;
                }
                if (p.ExitCode == 0) return "ok (profile " + profile + ")";
                string detail = (stderr + " " + stdout).Trim();
                if (detail.Length > 200) detail = detail.Substring(0, 200);
                return "failed (profile " + profile + ", exit " + p.ExitCode + ")" + (detail.Length > 0 ? ": " + detail : string.Empty);
            }
        }

        private static string TryRegisterWithDsh(string installDir)
        {
            string dsh = FindDshExecutable();
            if (dsh == null) return "skipped (dsh CLI not found; install DeepSeek Harness then run: dsh plugin add <installDir>)";
            List<string> profiles = FindDshProfiles();
            if (profiles.Count == 0) return "skipped (no DSH profile found; install DeepSeek Harness then run: dsh plugin add <installDir>)";
            StringBuilder sb = new StringBuilder();
            foreach (string profile in profiles)
            {
                string result = RunDshPluginCommand(dsh, profile, "add", installDir);
                sb.Append(profile + ": " + result + "; ");
                if (result.StartsWith("ok")) break;
            }
            return sb.ToString().Trim();
        }

        private static void TryUnregisterFromDsh(string installDir)
        {
            string dsh = FindDshExecutable();
            if (dsh == null) return;
            foreach (string profile in FindDshProfiles())
            {
                try
                {
                    string result = RunDshPluginCommand(dsh, profile, "remove", "dsh-daylens");
                    if (result.StartsWith("ok")) { /* keep going: remove from any profile that has it */ }
                }
                catch { }
            }
        }
    }
}
