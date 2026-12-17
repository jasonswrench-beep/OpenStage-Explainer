// Private review package. No elevation, registry changes, shell commands or network.
using System;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Windows.Forms;
[assembly: AssemblyTitle("OpenStage Explainer • Build 10F Setup")]
[assembly: AssemblyProduct("OpenStage Explainer")]
[assembly: AssemblyVersion("0.10.6.0")]
internal static class ReviewSetup {
    const string Title = "OpenStage Explainer • Build 10F";
    const string App = "OpenStage Explainer.exe";
    static string Hash(Stream s) {
        using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(s)).Replace("-", "");
    }
    static void Install(string folder) {
        var resources = Assembly.GetExecutingAssembly();
        string hash;
        using (var text = new StreamReader(resources.GetManifestResourceStream("digest")))
            hash = text.ReadToEnd().Trim();
        Directory.CreateDirectory(folder);
        string path = Path.Combine(folder, App);
        using (var src = resources.GetManifestResourceStream("program")) {
            if (Hash(src) != hash) throw new InvalidDataException("The embedded file is damaged.");
            src.Position = 0;
            using (var file = new FileStream(path, FileMode.CreateNew, FileAccess.ReadWrite, FileShare.None)) {
                src.CopyTo(file);
                file.Flush(true);
                file.Position = 0;
                if (Hash(file) != hash) throw new IOException("Verification failed. Do not run this copy.");
            }
        }
    }
    [STAThread]
    static int Main(string[] args) {
        bool test = args.Length == 2 && args[0] == "--verify";
        try {
            if (test) {
                if (Directory.Exists(args[1]) || File.Exists(args[1])) return 2;
                Install(Path.GetFullPath(args[1]));
                return 0;
            }
            Application.EnableVisualStyles();
            using (var dialog = new FolderBrowserDialog()) {
                dialog.Description = "Choose where to put the unsigned OpenStage Explainer preview. Setup creates an OpenStage Explainer Build 10F folder. It leaves existing files and shortcuts alone.";
                if (dialog.ShowDialog() != DialogResult.OK) return 0;
                var folder = Path.Combine(dialog.SelectedPath, "OpenStage Explainer Build 10F");
                if (Directory.Exists(folder)) throw new IOException("That folder already exists. Choose another location.");
                Install(folder);
                MessageBox.Show("Setup finished. Open " + App + " in this folder.\n\n" + folder, Title);
                return 0;
            }
        } catch (Exception e) {
            if (!test) MessageBox.Show(e.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}
