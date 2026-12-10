using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;

namespace EmberDeck.Setup;

/// <summary>
/// The branded front of the installer: welcome with checks, options, progress, done/error. The EmberDeck mark is
/// the progress indicator (tiles light up along the E, as in the in-app setup), so installer and first run read
/// as one flow. German or English (L); the language switch sits top right on the first pages.
/// Arguments: --page=welcome|options|progress|done|error|cancelled shows a page for screenshots (no install),
/// --language=de|en preselects the language.
/// </summary>
public partial class MainWindow : Window
{
    private readonly PayloadInfo _payload = PayloadInfo.Read();
    private readonly ExistingInstall? _existing;
    private readonly Border[] _tiles = new Border[9];
    private readonly bool _reducedMotion = !SystemParameters.ClientAreaAnimation;
    private string _logPath = "";
    private bool _installing, _directoryTouched;
    private CancellationTokenSource? _cts;
    private Engine.CancelSignal? _cancel;
    private string _stage = "";
    private static readonly (int c, int r)[] EOrder = { (2, 0), (1, 0), (0, 0), (0, 1), (1, 1), (0, 2), (1, 2), (2, 2) };

    public MainWindow()
    {
        InitializeComponent();
        _existing = Engine.FindExisting(_payload.AppId);
        BuildMark();
        ApplyTexts();
        PrepareWelcome();
        SourceInitialized += (_, _) => RoundCorners();
        // Alt+F4 or the taskbar never close the window while the engine is installing; where cancelling is still
        // possible they ask for it, as the Cancel button does.
        Closing += (_, e) => { if (_installing) { e.Cancel = true; if (CanCancel) RequestCancel(); } };
        Loaded += (_, _) =>
        {
            AnimateMark();
            var page = Environment.GetCommandLineArgs().FirstOrDefault(a => a.StartsWith("--page="))?.Substring(7);
            if (page != null) PreviewPage(page);
        };
    }

    /* ---------------- language ---------------- */
    /// <summary>All fixed texts of the window in the current language (dynamic ones are set where they change).</summary>
    private void ApplyTexts()
    {
        Language = System.Windows.Markup.XmlLanguage.GetLanguage(L.English ? "en" : "de");
        VersionText.Text = $"Version {_payload.Version}" + (_payload.TestBuild ? " · Test" : "");
        AutomationProperties.SetName(CloseButton, L.T("Schließen", "Close"));
        AutomationProperties.SetName(Mark, L.T("EmberDeck-Logo", "EmberDeck logo"));
        AutomationProperties.SetName(LanguageSwitch, "Sprache · Language");
        foreach (var (button, active) in new[] { (LangDe, !L.English), (LangEn, L.English) })
        {
            button.FontWeight = active ? FontWeights.Bold : FontWeights.Normal;
            button.Foreground = (Brush)FindResource(active ? "Ink" : "Muted");
            AutomationProperties.SetItemStatus(button, active ? L.T("ausgewählt", "selected") : "");
        }
        WelcomeTitle.Text = L.T("EmberDeck installieren", "Install EmberDeck");
        WelcomeText.Text = L.T("Dein Touch-Dashboard für Leistung, Musik, Spiele und Smart Home. Nach der Installation führt dich EmberDeck in wenigen Schritten durch die Einrichtung.",
            "Your touch dashboard for performance, music, games and smart home. After installation, EmberDeck guides you through the setup in a few steps.");
        OptionsButton.Content = L.T("Optionen", "Options");
        InstallButton.Content = InstallButton2.Content = L.T("Installieren", "Install");
        OptionsTitle.Text = L.T("Optionen", "Options");
        AllUsersTitle.Text = L.T("Für alle Benutzer", "For all users");
        AutomationProperties.SetName(AllUsers, AllUsersTitle.Text);
        AllUsersText.Text = L.T("Mit EmberDeck-Dienst für CPU-Temperatur und FPS in Spielen. Windows fragt einmal nach Adminrechten.",
            "With the EmberDeck service for CPU temperature and FPS in games. Windows asks for admin rights once.");
        CurrentUserTitle.Text = L.T("Nur für mich", "Just for me");
        AutomationProperties.SetName(CurrentUser, CurrentUserTitle.Text);
        CurrentUserText.Text = L.T("Ohne Adminrechte. Die CPU-Temperatur fehlt dann; FPS lassen sich später einmal freischalten.",
            "Without admin rights. The CPU temperature is then missing; FPS can be enabled once later.");
        PawnIoText.Text = L.T("Treiber für die CPU-Temperatur mitinstallieren (PawnIO, signiert, wird geprüft geladen)",
            "Also install the driver for the CPU temperature (PawnIO, signed, downloaded and verified)");
        AutomationProperties.SetName(PawnIoBox, L.T("Treiber für die CPU-Temperatur mitinstallieren", "Also install the driver for the CPU temperature"));
        PawnIoBox.ToolTip = L.T("PawnIO: offizieller, signierter Treiber. Setup lädt genau diese Version, prüft Prüfsumme und Signatur und installiert sie. Bleibt beim Entfernen von EmberDeck erhalten.",
            "PawnIO: official, signed driver. Setup downloads exactly this version, checks its checksum and signature and installs it. It stays when EmberDeck is removed.");
        AutomationProperties.SetName(FolderBox, L.T("Installationsordner", "Installation folder"));
        BrowseButton.Content = L.T("Ändern …", "Change …");
        DesktopBox.Content = L.T("Desktop-Verknüpfung", "Desktop shortcut");
        AutostartBox.Content = L.T("Mit Windows starten", "Start with Windows");
        AutostartBox.ToolTip = L.T("Startet nur, wenn der Dashboard-Bildschirm angeschlossen ist.", "Only starts when the dashboard screen is connected.");
        UpdatesBox.Content = L.T("Updates automatisch installieren", "Install updates automatically");
        UpdatesBox.ToolTip = L.T("Neue Versionen von GitHub werden nach einem kurzen Hinweis selbst installiert, nur mit gültiger Signatur. Ohne Haken meldet EmberDeck sie nur. Änderbar unter Einstellungen → Hilfe & Info.", "New versions from GitHub are installed by themselves after a short notice, only with a valid signature. Without the tick EmberDeck only reports them. Can be changed under Settings → Help & info.");
        StartBox.Content = L.T("Danach starten und einrichten", "Start and set up afterwards");
        BackButton.Content = L.T("Zurück", "Back");
        ProgressTitle.Text = L.T("Wird installiert …", "Installing …");
        StageText.Text = L.T("Wird vorbereitet …", "Preparing …");
        DoneTitle.Text = L.T("EmberDeck ist bereit", "EmberDeck is ready");
        DoneText.Text = L.T("Gleich startet die Einrichtung: Bildschirm, Dashboard und Design in wenigen Schritten.", "The setup starts in a moment: screen, dashboard and design in a few steps.");
        DoneCloseButton.Content = L.T("Schließen", "Close");
        LaunchButton.Content = L.T("Jetzt einrichten", "Set up now");
        ErrorTitle.Text = L.T("Das hat nicht geklappt", "That did not work");
        LogButton.Content = L.T("Protokoll öffnen", "Open log");
        UserInstallButton.Content = L.T("Nur für mich installieren", "Install just for me");
        RetryButton.Content = L.T("Erneut versuchen", "Try again");
        CancelInstallButton.Content = L.T("Abbrechen", "Cancel");
        ErrorCloseButton.Content = L.T("Schließen", "Close");
    }
    private void OnLanguage(object sender, RoutedEventArgs e)
    {
        if (_installing) return;
        L.English = (string)((Button)sender).Tag == "en";
        ApplyTexts();
        PrepareWelcome();
    }

    /* ---------------- brand mark ---------------- */
    private static Color Mix(string a, string b, double k)
    {
        byte C(string h, int i) => Convert.ToByte(h.Substring(i, 2), 16);
        byte M(int i) => (byte)Math.Round(C(a, i) * (1 - k) + C(b, i) * k);
        return Color.FromRgb(M(1), M(3), M(5));
    }
    private void BuildMark()
    {
        for (var i = 0; i < 9; i++)
        {
            int c = i % 3, r = i / 3;
            var dim = c == 2 && r == 1;
            var tile = new Border
            {
                Width = 30, Height = 30, CornerRadius = new CornerRadius(8.75), HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top,
                Margin = new Thickness(7.5 + c * 37.5, 7.5 + r * 37.5, 0, 0), Tag = dim ? Color.FromRgb(0x3a, 0x2f, 0x40) : Mix("#ff7a59", "#d63d8f", (c + r) / 4.0),
                Background = new SolidColorBrush(Color.FromRgb(0x2a, 0x25, 0x30)), RenderTransformOrigin = new Point(.5, .5), RenderTransform = new ScaleTransform(1, 1),
            };
            _tiles[i] = tile;
            Mark.Children.Add(tile);
        }
    }
    private Border Tile(int c, int r) => _tiles[r * 3 + c];
    /// <summary>Lights the first <paramref name="lit"/> tiles along the E (0–8); 9 also shows the dark key.</summary>
    private void LightTiles(int lit, bool animate)
    {
        for (var k = 0; k < EOrder.Length; k++) SetTile(Tile(EOrder[k].c, EOrder[k].r), k < lit, animate, k);
        SetTile(Tile(2, 1), lit >= 9, animate, 8);
    }
    private void SetTile(Border tile, bool on, bool animate, int order)
    {
        var target = on ? (Color)tile.Tag : Color.FromRgb(0x2a, 0x25, 0x30);
        var brush = (SolidColorBrush)tile.Background;
        if (brush.Color == target) return;
        if (brush.IsFrozen) tile.Background = brush = brush.Clone();
        if (!animate || _reducedMotion) { brush.Color = target; return; }
        var delay = TimeSpan.FromMilliseconds(order * 55);
        brush.BeginAnimation(SolidColorBrush.ColorProperty, new ColorAnimation(target, TimeSpan.FromMilliseconds(280)) { BeginTime = delay });
        if (on)
        {
            var scale = (ScaleTransform)tile.RenderTransform;
            var drop = new DoubleAnimation(1.45, 1, TimeSpan.FromMilliseconds(420)) { BeginTime = delay, EasingFunction = new BackEase { Amplitude = .35, EasingMode = EasingMode.EaseOut } };
            scale.BeginAnimation(ScaleTransform.ScaleXProperty, drop);
            scale.BeginAnimation(ScaleTransform.ScaleYProperty, drop);
        }
    }
    /// <summary>Welcome: the lit tiles drop along the E, then the dark key appears (the app's start animation, shortened).</summary>
    private void AnimateMark() => LightTiles(9, animate: true);

    /* ---------------- pages ---------------- */
    private void Show(FrameworkElement page)
    {
        foreach (var p in new FrameworkElement[] { WelcomePage, OptionsPage, ProgressPage, DonePage, ErrorPage }) p.Visibility = p == page ? Visibility.Visible : Visibility.Collapsed;
        // The language is chosen before installing; afterwards the switch would only change half the texts.
        LanguageSwitch.Visibility = page == WelcomePage || page == OptionsPage ? Visibility.Visible : Visibility.Collapsed;
        if (_reducedMotion) return;
        page.Opacity = 0;
        page.RenderTransform = new TranslateTransform(14, 0);
        page.BeginAnimation(OpacityProperty, new DoubleAnimation(1, TimeSpan.FromMilliseconds(260)));
        ((TranslateTransform)page.RenderTransform).BeginAnimation(TranslateTransform.XProperty, new DoubleAnimation(0, TimeSpan.FromMilliseconds(320)) { EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut } });
    }

    private void PrepareWelcome()
    {
        var allUsers = _existing?.AllUsers ?? !_payload.TestBuild;
        if (AllUsers.IsChecked != true && CurrentUser.IsChecked != true) (allUsers ? AllUsers : CurrentUser).IsChecked = true;
        AllUsers.IsEnabled = !_payload.TestBuild && _existing == null;
        CurrentUser.IsEnabled = _existing == null;
        if (!_directoryTouched) FolderBox.Text = _existing?.Location is { Length: > 0 } location ? location : Engine.DefaultDirectory(AllUsers.IsChecked == true, _payload.Title);
        FolderBox.IsEnabled = _existing == null;
        // An update keeps the update mode from the settings; only a new installation asks.
        UpdatesBox.Visibility = _existing == null ? Visibility.Visible : Visibility.Collapsed;
        if (_existing != null)
        {
            var newer = CompareVersions(_existing.Version, _payload.Version);
            WelcomeTitle.Text = newer > 0 ? L.T("Neuere Version installiert", "Newer version installed") : newer == 0 ? L.T("EmberDeck reparieren", "Repair EmberDeck") : L.T("EmberDeck aktualisieren", "Update EmberDeck");
            WelcomeText.Text = newer > 0
                ? L.T($"Installiert ist bereits Version {_existing.Version}. Diese Version ({_payload.Version}) ist älter; deine Einstellungen bleiben in jedem Fall erhalten.",
                    $"Version {_existing.Version} is already installed. This version ({_payload.Version}) is older; your settings stay either way.")
                : newer == 0 ? L.T($"Version {_existing.Version} ist schon installiert. Erneut installieren ersetzt die Programmdateien; deine Einstellungen und Dashboards bleiben.",
                    $"Version {_existing.Version} is already installed. Installing again replaces the program files; your settings and dashboards stay.")
                : L.T($"Aktualisiert Version {_existing.Version} auf {_payload.Version}. Deine Einstellungen, Dashboards und Zugangsdaten bleiben erhalten.",
                    $"Updates version {_existing.Version} to {_payload.Version}. Your settings, dashboards and credentials stay.");
            InstallButton.Content = newer > 0 ? L.T("Trotzdem installieren", "Install anyway") : newer == 0 ? L.T("Erneut installieren", "Install again") : L.T("Aktualisieren", "Update");
        }
        RefreshChecks();
    }

    private void RefreshChecks()
    {
        Checks.Children.Clear();
        var supported = Engine.WindowsSupported(out var windows);
        AddCheck(supported, supported ? windows : windows + L.T(": EmberDeck braucht Windows 10 (2004) oder neuer, 64 Bit.", ": EmberDeck needs Windows 10 (2004) or newer, 64-bit."));
        var free = Engine.FreeBytes(FolderBox.Text);
        var enough = free < 0 || free > _payload.InstalledBytes * 1.2;
        AddCheck(enough, free < 0 ? L.T("Freier Speicher: nicht lesbar", "Free space: cannot be read") : L.T($"{Format(free)} frei · braucht etwa {Format(_payload.InstalledBytes)}", $"{Format(free)} free · needs about {Format(_payload.InstalledBytes)}"));
        var webview = Engine.WebView2Installed();
        AddCheck(webview, webview ? L.T("Microsoft WebView2 ist vorhanden", "Microsoft WebView2 is present") : L.T("Microsoft WebView2 fehlt (wird für die Oberfläche gebraucht)", "Microsoft WebView2 is missing (needed for the interface)"),
            webview ? null : L.T("Jetzt installieren", "Install now"), OnInstallWebView);
        if (!_payload.Present) AddCheck(false, L.T("Vorschau: dieses Setup enthält keine Installationsdateien.", "Preview: this setup contains no installation files."));
        var placeOk = CurrentUser.IsChecked == true || _payload.TestBuild || Engine.AllowedAllUsersDirectory(FolderBox.Text);
        if (!placeOk) AddCheck(false, _existing != null
            ? L.T("Die vorhandene Installation liegt außerhalb von „Programme“ und kann so nicht aktualisiert werden: bitte unter Einstellungen → Apps → Installierte Apps deinstallieren (Einstellungen bleiben erhalten) und neu installieren.",
                "The existing installation is outside “Program Files” and cannot be updated like this: please uninstall it under Settings → Apps → Installed apps (your settings stay) and install again.")
            : L.T("Für alle Benutzer nur unter „Programme“: in anderen Ordnern könnten alle Konten die Programmdateien verändern.",
                "For all users only under “Program Files”: in other folders every account could change the program files."));
        InstallButton.IsEnabled = InstallButton2.IsEnabled = supported && enough && _payload.Present && placeOk;
        TargetText.Text = (CurrentUser.IsChecked == true ? L.T("Nur für dich", "Just for you") : L.T("Für alle Benutzer", "For all users")) + " · " + FolderBox.Text;
        // CPU temperature: the service needs the PawnIO driver (Intel, AMD Ryzen). Offered only where it is missing and an
        // installation for all users can install it.
        var offerPawnIo = !_payload.TestBuild && CurrentUser.IsChecked != true && _pawnIoMissing;
        PawnIoBox.Visibility = offerPawnIo ? Visibility.Visible : Visibility.Collapsed;
        if (offerPawnIo && PawnIoBox.IsChecked == true) AddCheck(true, L.T("Treiber für die CPU-Temperatur (PawnIO) wird geprüft mitinstalliert", "The CPU temperature driver (PawnIO) is verified and installed too"));
    }

    // Read once: the PawnIO uninstall entry and the CPU vendor do not change while Setup is open.
    private readonly bool _pawnIoMissing = PawnIoDriver.SupportedCpu() &&!PawnIoDriver.Installed();

    private void AddCheck(bool ok, string text, string? action = null, RoutedEventHandler? onAction = null)
    {
        var row = new DockPanel { Margin = new Thickness(0, 0, 0, 8), LastChildFill = true };
        var icon = ok
            ? (UIElement)new System.Windows.Shapes.Path { Data = Geometry.Parse("M2,8 L6,12 L14,3"), Stroke = (Brush)FindResource("Good"), StrokeThickness = 2.2, Width = 16, Height = 16, Margin = new Thickness(0, 3, 12, 0), StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round }
            : new Ellipse { Width = 9, Height = 9, Fill = (Brush)FindResource("Warn"), Margin = new Thickness(3, 6, 15, 0), VerticalAlignment = VerticalAlignment.Top };
        DockPanel.SetDock(icon, Dock.Left);
        row.Children.Add(icon);
        if (action != null)
        {
            var button = new Button { Content = action, Style = (Style)FindResource("Link"), MinHeight = 32, Margin = new Thickness(8, -6, 0, 0) };
            button.Click += onAction;
            DockPanel.SetDock(button, Dock.Right);
            row.Children.Add(button);
        }
        row.Children.Add(new TextBlock { Text = text, Style = (Style)FindResource("Body"), Foreground = (Brush)FindResource(ok ? "Ink" : "Muted") });
        Checks.Children.Add(row);
    }

    private static string Format(long bytes) => bytes >= 1L << 30 ? $"{bytes / (double)(1L << 30):0.#} GB" : $"{bytes / (double)(1 << 20):0} MB";
    private static int CompareVersions(string a, string b) => Version.TryParse(a, out var x) && Version.TryParse(b, out var y) ? x.CompareTo(y) : 0;

    /* ---------------- events ---------------- */
    private void OnDrag(object sender, MouseButtonEventArgs e) { if (e.ButtonState == MouseButtonState.Pressed) DragMove(); }
    private void OnClose(object sender, RoutedEventArgs e) { if (!_installing) Close(); else if (CanCancel) RequestCancel(); }
    private void OnCancelInstall(object sender, RoutedEventArgs e) => RequestCancel();

    /// <summary>Before the engine copies anything, always; while files are copied only for a new installation (Inno
    /// removes them again, but does not restore files an update has replaced); never once the service is set up.</summary>
    private bool CanCancel => _installing && _cancel is { Requested: false }
        && (_stage is "" or "prepare" or "closing" or "driver-download" || (_stage == "copying" && _existing == null));

    private void RequestCancel()
    {
        if (!CanCancel) return;
        _cancel!.Request();
        // Only the driver download listens to the token; a running engine stops through the signal file.
        if (_stage == "driver-download") _cts?.Cancel();
        CancelInstallButton.IsEnabled = false;
        StageText.Text = L.T("Wird abgebrochen …", "Cancelling …");
    }

    private void UpdateCancelButton()
    {
        CancelInstallButton.Visibility = CanCancel || _cancel?.Requested == true ? Visibility.Visible : Visibility.Collapsed;
        CloseButton.IsEnabled = !_installing || CanCancel;
    }
    private void OnOptions(object sender, RoutedEventArgs e) { Show(OptionsPage); AllUsers.Focus(); }
    private void OnBack(object sender, RoutedEventArgs e) { RefreshChecks(); Show(WelcomePage); }
    private void OnScope(object sender, RoutedEventArgs e)
    {
        if (!IsLoaded || _existing != null) return;
        if (!_directoryTouched) FolderBox.Text = Engine.DefaultDirectory(AllUsers.IsChecked == true, _payload.Title);
        RefreshChecks();
    }
    private void OnFolderChanged(object sender, TextChangedEventArgs e) { if (IsLoaded && FolderBox.IsKeyboardFocused) _directoryTouched = true; if (IsLoaded) RefreshChecks(); }
    private void OnBrowse(object sender, RoutedEventArgs e)
    {
        using var dialog = new System.Windows.Forms.FolderBrowserDialog { Description = L.T("Ordner für EmberDeck wählen", "Choose a folder for EmberDeck"), SelectedPath = FolderBox.Text, ShowNewFolderButton = true };
        if (dialog.ShowDialog() != System.Windows.Forms.DialogResult.OK) return;
        _directoryTouched = true;
        FolderBox.Text = dialog.SelectedPath.TrimEnd('\\').EndsWith(_payload.Title, StringComparison.OrdinalIgnoreCase) ? dialog.SelectedPath : System.IO.Path.Combine(dialog.SelectedPath, _payload.Title);
    }

    private async void OnInstallWebView(object sender, RoutedEventArgs e)
    {
        ((Button)sender).IsEnabled = false; ((Button)sender).Content = L.T("Wird geladen …", "Downloading …");
        try { await Engine.InstallWebView2Async(CancellationToken.None); }
        catch (Exception ex) { MessageBox.Show(this, L.T("WebView2 konnte nicht installiert werden: ", "WebView2 could not be installed: ") + ex.Message, "EmberDeck Setup"); }
        RefreshChecks();
    }

    private void OnInstall(object sender, RoutedEventArgs e) => _ = InstallAsync(CurrentUser.IsChecked != true);
    private void OnUserInstall(object sender, RoutedEventArgs e) { CurrentUser.IsChecked = true; if (!_directoryTouched) FolderBox.Text = Engine.DefaultDirectory(false, _payload.Title); _ = InstallAsync(false); }
    private void OnRetry(object sender, RoutedEventArgs e) { RefreshChecks(); Show(WelcomePage); }
    private void OnLog(object sender, RoutedEventArgs e) { if (File.Exists(_logPath)) Process.Start(new ProcessStartInfo(System.IO.Path.Combine(Environment.SystemDirectory, "notepad.exe"), "\"" + _logPath + "\"") { UseShellExecute = true }); }

    private async Task InstallAsync(bool allUsers)
    {
        if (_installing) return;
        _installing = true; _stage = ""; _cancel = new Engine.CancelSignal();
        CancelInstallButton.IsEnabled = true; UpdateCancelButton();
        ProgressTitle.Text = _existing != null ? L.T("Wird aktualisiert …", "Updating …") : L.T("Wird installiert …", "Installing …");
        SetProgress(0, L.T("Wird vorbereitet …", "Preparing …"));
        BuildStages(allUsers, _existing != null);
        LightTiles(0, animate: false);
        Show(ProgressPage);
        var options = new InstallOptions
        {
            AllUsers = allUsers, Directory = FolderBox.Text.Trim().TrimEnd('\\'), DesktopIcon = DesktopBox.IsChecked == true,
            Autostart = AutostartBox.IsChecked == true, StartAfter = StartBox.IsChecked == true, Update = _existing != null,
            PawnIo = allUsers && PawnIoBox.Visibility == Visibility.Visible && PawnIoBox.IsChecked == true,
        };
        if (allUsers) StageText.Text = L.T("Windows fragt gleich nach Adminrechten …", "Windows will ask for admin rights …");
        _cts = new CancellationTokenSource();
        Engine.Result result;
        try
        {
            result = await Engine.InstallAsync(_payload, options, new Progress<(int percent, string stage)>(p =>
            {
                if (p.stage.Length > 0 && p.stage != "cancelling") _stage = p.stage;
                AdvanceStage(p.stage);
                SetProgress(p.percent, _cancel.Requested && p.stage != "done" ? L.T("Wird abgebrochen …", "Cancelling …") : StageName(p.stage));
                UpdateCancelButton();
            }), _cts.Token, _cancel);
        }
        catch (Exception ex) { result = new Engine.Result { ExitCode = -1, Error = ex.Message }; }
        _installing = false; CloseButton.IsEnabled = true; _logPath = result.LogPath; UpdateCancelButton();
        if (result.ExitCode == 0)
        {
            SetProgress(100, L.T("Fertig.", "Done."));
            LightTiles(9, animate: true);
            DoneTitle.Text = _existing != null ? L.T("EmberDeck ist aktualisiert", "EmberDeck is updated") : L.T("EmberDeck ist bereit", "EmberDeck is ready");
            DoneText.Text = _existing != null ? L.T("Deine Einstellungen und Dashboards sind geblieben. In „Hilfe & Info“ siehst du, was neu ist.", "Your settings and dashboards stayed. “Help & info” shows what is new.")
                : L.T("Gleich startet die Einrichtung: Bildschirm, Dashboard und Design in wenigen Schritten.", "The setup starts in a moment: screen, dashboard and design in a few steps.");
            LaunchButton.Content = _existing != null ? L.T("EmberDeck starten", "Start EmberDeck") : L.T("Jetzt einrichten", "Set up now");
            Show(DonePage);
            _installedDirectory = options.Directory;
            // Autostart belongs to the signed-in user: written here (not elevated), never by the elevated engine,
            // which could run under another administrator's account.
            if (options.Autostart && !_payload.TestBuild) Engine.SetAutostart(options.Directory);
            // The update choice is handed to EmberDeck's next start the same way (signed-in user, read once).
            if (_existing == null && !_payload.TestBuild) Engine.SetUpdateMode(UpdatesBox.IsChecked == true);
            if (options.StartAfter) { await Task.Delay(_reducedMotion ? 400 : 1300); Launch(); }
        }
        else if (result.Cancelled)
        {
            // Cancel page: what happened to the files, then close or start again.
            ErrorTitle.Text = L.T("Installation abgebrochen", "Installation cancelled");
            ErrorText.Text = result.Error ?? Engine.CancelledText(_existing != null);
            UserInstallButton.Visibility = Visibility.Collapsed;
            LogButton.Visibility = File.Exists(_logPath) ? Visibility.Visible : Visibility.Collapsed;
            ErrorCloseButton.Visibility = Visibility.Visible;
            RetryButton.Content = L.T("Erneut installieren", "Install again");
            LightTiles(0, animate: true);
            Show(ErrorPage);
        }
        else
        {
            ErrorTitle.Text = L.T("Das hat nicht geklappt", "That did not work");
            RetryButton.Content = L.T("Erneut versuchen", "Try again");
            ErrorCloseButton.Visibility = Visibility.Visible;
            ErrorText.Text = result.Error ?? L.T("Unbekannter Fehler.", "Unknown error.");
            // Declined UAC: "only for me" is offered for a new installation, never beside an existing all-users one
            // (that would create a second copy instead of updating it).
            UserInstallButton.Visibility = result.ExitCode == -1223 && !_payload.TestBuild && _existing == null ? Visibility.Visible : Visibility.Collapsed;
            if (result.ExitCode == -1223 && _existing?.AllUsers == true)
                ErrorText.Text = L.T("Die vorhandene Installation gilt für alle Benutzer; das Update braucht deshalb einmal Adminrechte. Deine Einstellungen bleiben dabei erhalten.",
                    "The existing installation is for all users, so the update needs admin rights once. Your settings stay.");
            LogButton.Visibility = File.Exists(_logPath) ? Visibility.Visible : Visibility.Collapsed;
            Show(ErrorPage);
        }
    }
    private string _installedDirectory = "";
    private void OnLaunch(object sender, RoutedEventArgs e) => Launch();
    private void OnFinishClose(object sender, RoutedEventArgs e) => Close();
    /// <summary>Starts EmberDeck (no admin rights: Setup runs as the user) and fades this window out into it.</summary>
    private void Launch()
    {
        if (_launched) return;
        _launched = true;
        try { Engine.StartApp(_installedDirectory, _payload.TestBuild, L.Code); }
        catch (System.ComponentModel.Win32Exception ex) when (Engine.BlockedByWindows(ex)) { MessageBox.Show(this, L.T("EmberDeck ist installiert. ", "EmberDeck is installed. ") + Engine.BlockedText, "EmberDeck Setup"); }
        catch (Exception ex) { MessageBox.Show(this, L.T("EmberDeck konnte nicht gestartet werden: ", "EmberDeck could not be started: ") + ex.Message, "EmberDeck Setup"); }
        if (_reducedMotion) { Close(); return; }
        var fade = new DoubleAnimation(0, TimeSpan.FromMilliseconds(350));
        fade.Completed += (_, _) => Close();
        BeginAnimation(OpacityProperty, fade);
    }
    private bool _launched;

    /// <summary>Steps of this run, shown as a short list under the bar (done, current, still to come).</summary>
    private (string id, string label)[] _stages = Array.Empty<(string, string)>();
    private int _stageIndex = -1;
    private void BuildStages(bool allUsers, bool update)
    {
        _stages = new[] { ("prepare", update ? L.T("Laufendes EmberDeck schließen", "Close running EmberDeck") : L.T("Vorbereiten", "Prepare")), ("copying", L.T("Dateien kopieren", "Copy files")) }
            .Concat(allUsers && !_payload.TestBuild && PawnIoBox.IsChecked == true && PawnIoBox.Visibility == Visibility.Visible ? new[] { ("driver", L.T("Treiber für CPU-Temperatur", "CPU temperature driver")) } : Array.Empty<(string, string)>())
            .Concat(allUsers && !_payload.TestBuild ? new[] { ("service", L.T("EmberDeck-Dienst einrichten", "Set up EmberDeck service")) } : Array.Empty<(string, string)>())
            .Concat(new[] { ("finishing", L.T("Abschließen", "Finish")) }).ToArray();
        _stageIndex = 0; DrawStages();
    }
    private void AdvanceStage(string stage)
    {
        var index = stage == "done" ? _stages.Length : Array.FindIndex(_stages, s => s.id == stage || (stage == "closing" && s.id == "prepare"));
        if (index > _stageIndex) { _stageIndex = index; DrawStages(); }
    }
    private void DrawStages()
    {
        StageList.Children.Clear();
        for (var i = 0; i < _stages.Length; i++)
        {
            var done = i < _stageIndex; var current = i == _stageIndex;
            var row = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 0, 0, 8) };
            row.Children.Add(done
                ? (UIElement)new System.Windows.Shapes.Path { Data = Geometry.Parse("M2,8 L6,12 L14,3"), Stroke = (Brush)FindResource("Good"), StrokeThickness = 2.2, Width = 16, Height = 16, Margin = new Thickness(0, 2, 12, 0) }
                : new Ellipse { Width = 8, Height = 8, Fill = current ? (Brush)FindResource("Accent") : new SolidColorBrush(Color.FromRgb(0x4a, 0x42, 0x4e)), Margin = new Thickness(4, 6, 16, 0), VerticalAlignment = VerticalAlignment.Top });
            row.Children.Add(new TextBlock { Text = _stages[i].label, Style = (Style)FindResource("Body"), Foreground = (Brush)FindResource(done || current ? "Ink" : "Muted") });
            StageList.Children.Add(row);
        }
    }

    private static string StageName(string stage) => stage switch
    {
        "closing" => L.T("EmberDeck wird kurz beendet …", "Closing EmberDeck for a moment …"),
        "copying" => L.T("Dateien werden kopiert …", "Copying files …"),
        "driver-download" => L.T("Treiber für die CPU-Temperatur wird geladen und geprüft …", "Downloading and verifying the CPU temperature driver …"),
        "driver" => L.T("Treiber für die CPU-Temperatur wird installiert …", "Installing the CPU temperature driver …"),
        "service" => L.T("EmberDeck-Dienst wird eingerichtet …", "Setting up the EmberDeck service …"),
        "finishing" => L.T("Letzte Schritte …", "Last steps …"),
        "done" => L.T("Fertig.", "Done."),
        _ => "",
    };
    private void SetProgress(int percent, string stage)
    {
        if (stage.Length > 0) StageText.Text = stage;
        if (percent < 0) return;
        PercentText.Text = $"{percent} %";
        var width = Track.ActualWidth * percent / 100.0;
        if (_reducedMotion) Fill.Width = width;
        else Fill.BeginAnimation(WidthProperty, new DoubleAnimation(width, TimeSpan.FromMilliseconds(180)));
        LightTiles(Math.Min(8, percent * 8 / 100), animate: true);
    }

    private void PreviewPage(string page)
    {
        switch (page)
        {
            case "options": Show(OptionsPage); break;
            case "progress": ProgressTitle.Text = L.T("Wird installiert …", "Installing …"); LightTiles(0, false); BuildStages(true, false); AdvanceStage("copying"); Show(ProgressPage); Dispatcher.BeginInvoke(new Action(() => SetProgress(62, StageName("copying"))), System.Windows.Threading.DispatcherPriority.Loaded); break;
            case "done": LightTiles(9, false); Show(DonePage); break;
            case "error": ErrorText.Text = L.T("Die Windows-Bestätigung wurde abgelehnt. Ohne Adminrechte kannst du EmberDeck „Nur für mich“ installieren.", "The Windows confirmation was declined. Without admin rights you can install EmberDeck “Just for me”."); UserInstallButton.Visibility = Visibility.Visible; Show(ErrorPage); break;
            case "cancelled": ErrorTitle.Text = L.T("Installation abgebrochen", "Installation cancelled"); ErrorText.Text = Engine.CancelledText(false); RetryButton.Content = L.T("Erneut installieren", "Install again"); LogButton.Visibility = Visibility.Collapsed; LightTiles(0, false); Show(ErrorPage); break;
        }
    }

    /* Windows 11: rounded window corners like other modern windows. */
    private void RoundCorners()
    {
        try { var preference = 2; DwmSetWindowAttribute(new WindowInteropHelper(this).Handle, 33, ref preference, sizeof(int)); }
        catch (Exception ex) when (ex is DllNotFoundException or EntryPointNotFoundException) { }
    }
    [DllImport("dwmapi.dll")] private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);
}
