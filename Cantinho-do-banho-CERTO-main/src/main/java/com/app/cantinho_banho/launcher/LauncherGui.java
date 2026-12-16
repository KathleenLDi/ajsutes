package com.app.cantinho_banho.launcher;

import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Component;
import java.awt.Cursor;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.GridBagConstraints;
import java.awt.GridBagLayout;
import java.awt.GridLayout;
import java.awt.Image;
import java.awt.Insets;
import java.awt.RenderingHints;
import java.awt.event.FocusAdapter;
import java.awt.event.FocusEvent;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;
import java.awt.geom.RoundRectangle2D;
import java.io.File;
import java.io.InputStream;
import java.util.concurrent.atomic.AtomicReference;
import javax.imageio.ImageIO;
import javax.swing.BorderFactory;
import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.ImageIcon;
import javax.swing.JButton;
import javax.swing.JCheckBox;
import javax.swing.JComponent;
import javax.swing.JDialog;
import javax.swing.JFileChooser;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JScrollPane;
import javax.swing.JTextArea;
import javax.swing.JTextField;
import javax.swing.SwingConstants;
import javax.swing.SwingUtilities;
import javax.swing.SwingWorker;
import javax.swing.UIManager;
import javax.swing.border.CompoundBorder;
import javax.swing.border.EmptyBorder;
import javax.swing.border.LineBorder;
import javax.swing.event.DocumentEvent;
import javax.swing.event.DocumentListener;

public class LauncherGui {

    // Paleta fiel ao site (style.css)
    private static final Color BG_DARK = new Color(0x05, 0x05, 0x05);
    private static final Color BG_SURFACE = new Color(0x0A, 0x0A, 0x0A);
    private static final Color BG_CARD = new Color(0x16, 0x16, 0x16);
    private static final Color BG_INPUT = new Color(0x1E, 0x1E, 0x1E);
    private static final Color GOLD = new Color(0xC9, 0xA9, 0x6E);
    private static final Color GOLD_LIGHT = new Color(0xE8, 0xD5, 0xA3);
    private static final Color GOLD_DARK = new Color(0x9A, 0x7A, 0x4A);
    private static final Color BORDER_GOLD = new Color(0x3D, 0x33, 0x21);
    private static final Color TEXT_MAIN = new Color(0xF0, 0xEB, 0xE3);
    private static final Color TEXT_MUTED = new Color(0xB8, 0xAF, 0xA4);
    private static final Color GREEN = new Color(0x25, 0xD3, 0x66);
    private static final Color RED = new Color(0xDC, 0x35, 0x45);

    private static final Font FONT_DISPLAY = new Font("Georgia", Font.BOLD, 24);
    private static final Font FONT_EYEBROW = new Font("Georgia", Font.BOLD, 10);
    private static final Font FONT_SECTION = new Font("Georgia", Font.BOLD, 12);
    private static final Font FONT_LABEL = new Font("Segoe UI", Font.PLAIN, 12);
    private static final Font FONT_INPUT = new Font("Segoe UI", Font.PLAIN, 13);
    private static final Font FONT_BTN = new Font("Georgia", Font.BOLD, 12);
    private static final Font FONT_MONO = new Font("Consolas", Font.PLAIN, 12);

    private final ServerConfig config;
    private final ServerManager serverManager;

    private JFrame frame;
    private JTextField txtPort;
    private JTextField txtContextPath;
    private JTextField txtDbHost;
    private JTextField txtDbPort;
    private JTextField txtDbName;
    private JTextField txtDbUser;
    private JPasswordField txtDbPass;
    private JCheckBox chkOpenBrowser;

    private JLabel lblStatusBadge;
    private JLabel lblUrlPreview;
    private JLabel lblLocalDir;
    private JLabel lblDbTestStatus;
    private JTextArea txtLogs;

    private JButton btnBrowseFolder;
    private JButton btnResetFolder;
    private GoldButton btnStartStop;
    private GoldButton btnOpenSite;
    private GoldButton btnOpenAdmin;
    private GoldButton btnTestDb;
    private GoldButton btnSaveConfig;

    public LauncherGui(ServerConfig config, ServerManager serverManager) {
        this.config = config;
        this.serverManager = serverManager;
    }

    /**
     * Diálogo inicial elegante (mesmo visual do site) para escolher Interface vs Terminal.
     * Retorna "gui", "cli" ou null se cancelado.
     */
    public static String perguntarModoDialogo() {
        configurarLookAndFeel();
        AtomicReference<String> escolha = new AtomicReference<>(null);
        try {
            SwingUtilities.invokeAndWait(() -> {
                JDialog dialog = new JDialog((JFrame) null, "Cantinho do Banho — Modo de Execução", true);
                dialog.setDefaultCloseOperation(JDialog.DISPOSE_ON_CLOSE);
                dialog.setResizable(false);

                Image logo = carregarLogo();
                if (logo != null) {
                    dialog.setIconImage(logo);
                }

                JPanel root = new JPanel(new BorderLayout(0, 16));
                root.setBackground(BG_DARK);
                root.setBorder(new CompoundBorder(
                        new LineBorder(BORDER_GOLD, 1),
                        new EmptyBorder(26, 30, 24, 30)
                ));

                // Topo com logo e título
                JPanel header = new JPanel();
                header.setOpaque(false);
                header.setLayout(new BoxLayout(header, BoxLayout.Y_AXIS));

                if (logo != null) {
                    JLabel lblLogo = new JLabel(new ImageIcon(logo.getScaledInstance(58, 58, Image.SCALE_SMOOTH)));
                    lblLogo.setAlignmentX(Component.CENTER_ALIGNMENT);
                    header.add(lblLogo);
                    header.add(Box.createVerticalStrut(10));
                }

                JLabel eyebrow = new JLabel("✦  PET SHOP PREMIUM  ✦");
                eyebrow.setFont(FONT_EYEBROW);
                eyebrow.setForeground(GOLD);
                eyebrow.setAlignmentX(Component.CENTER_ALIGNMENT);
                header.add(eyebrow);
                header.add(Box.createVerticalStrut(4));

                JLabel title = new JLabel("Cantinho do Banho");
                title.setFont(FONT_DISPLAY);
                title.setForeground(TEXT_MAIN);
                title.setAlignmentX(Component.CENTER_ALIGNMENT);
                header.add(title);
                header.add(Box.createVerticalStrut(6));

                JLabel sub = new JLabel("Como deseja iniciar o painel do servidor?");
                sub.setFont(new Font("Segoe UI", Font.PLAIN, 13));
                sub.setForeground(TEXT_MUTED);
                sub.setAlignmentX(Component.CENTER_ALIGNMENT);
                header.add(sub);

                root.add(header, BorderLayout.NORTH);

                // Botões de escolha
                JPanel buttons = new JPanel(new GridLayout(1, 2, 14, 0));
                buttons.setOpaque(false);
                buttons.setBorder(new EmptyBorder(8, 0, 4, 0));

                GoldButton btnGui = new GoldButton("Interface Gráfica", true);
                btnGui.setPreferredSize(new Dimension(190, 46));
                btnGui.addActionListener(e -> {
                    escolha.set("gui");
                    dialog.dispose();
                });

                GoldButton btnCli = new GoldButton("Terminal (Menu)", false);
                btnCli.setPreferredSize(new Dimension(190, 46));
                btnCli.addActionListener(e -> {
                    escolha.set("cli");
                    dialog.dispose();
                });

                buttons.add(btnGui);
                buttons.add(btnCli);
                root.add(buttons, BorderLayout.CENTER);

                JLabel hint = new JLabel("Você pode pular esta etapa usando --gui ou --terminal", SwingConstants.CENTER);
                hint.setFont(new Font("Segoe UI", Font.PLAIN, 11));
                hint.setForeground(new Color(0x78, 0x71, 0x67));
                root.add(hint, BorderLayout.SOUTH);

                dialog.setContentPane(root);
                dialog.pack();
                dialog.setLocationRelativeTo(null);
                dialog.setVisible(true);
            });
        } catch (Exception e) {
            return "cli";
        }
        return escolha.get();
    }

    public void show() {
        configurarLookAndFeel();
        SwingUtilities.invokeLater(this::criarJanela);
    }

    private void criarJanela() {
        frame = new JFrame("Cantinho do Banho — Painel do Servidor");
        frame.setDefaultCloseOperation(JFrame.DO_NOTHING_ON_CLOSE);
        frame.setMinimumSize(new Dimension(820, 680));
        frame.setPreferredSize(new Dimension(860, 720));

        Image logo = carregarLogo();
        if (logo != null) {
            frame.setIconImage(logo);
        }

        frame.addWindowListener(new WindowAdapter() {
            @Override
            public void windowClosing(WindowEvent e) {
                encerrarAplicacao();
            }
        });

        JPanel root = new JPanel(new BorderLayout(0, 14));
        root.setBackground(BG_DARK);
        root.setBorder(new EmptyBorder(18, 22, 18, 22));

        // 1. Cabeçalho
        root.add(criarCabecalho(logo), BorderLayout.NORTH);

        // 2. Conteúdo central: Cards de configuração + Ações + Console de Log
        JPanel center = new JPanel(new BorderLayout(0, 14));
        center.setOpaque(false);

        JPanel cardsGrid = new JPanel(new GridLayout(1, 2, 16, 0));
        cardsGrid.setOpaque(false);
        cardsGrid.add(criarCardServidor());
        cardsGrid.add(criarCardBanco());

        JPanel topSection = new JPanel(new BorderLayout(0, 14));
        topSection.setOpaque(false);
        topSection.add(cardsGrid, BorderLayout.CENTER);
        topSection.add(criarBarraAcoes(), BorderLayout.SOUTH);

        center.add(topSection, BorderLayout.NORTH);
        center.add(criarPainelLogs(), BorderLayout.CENTER);

        root.add(center, BorderLayout.CENTER);

        // 3. Rodapé discreto
        JLabel footer = new JLabel("© Cantinho do Banho — Tomcat 9 Embutido • Configurações prontas e comutáveis", SwingConstants.CENTER);
        footer.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        footer.setForeground(new Color(0x75, 0x6E, 0x64));
        root.add(footer, BorderLayout.SOUTH);

        frame.setContentPane(root);
        frame.pack();
        frame.setLocationRelativeTo(null);

        // Conecta logger do ServerManager ao console da interface
        serverManager.setLogger(this::appendLog);
        atualizarPreviewUrls();
        atualizarEstadoUI(false);

        appendLog("Painel Cantinho do Banho pronto. Revise as configurações e clique em 'Iniciar Servidor'.");

        frame.setVisible(true);
    }

    private JPanel criarCabecalho(Image logo) {
        JPanel panel = new JPanel(new BorderLayout(16, 0)) {
            @Override
            protected void paintComponent(Graphics g) {
                super.paintComponent(g);
                Graphics2D g2 = (Graphics2D) g.create();
                g2.setPaint(new GradientPaint(0, getHeight() - 1, BG_DARK, getWidth() / 2f, getHeight() - 1, GOLD));
                g2.fillRect(0, getHeight() - 1, getWidth() / 2, 1);
                g2.setPaint(new GradientPaint(getWidth() / 2f, getHeight() - 1, GOLD, getWidth(), getHeight() - 1, BG_DARK));
                g2.fillRect(getWidth() / 2, getHeight() - 1, getWidth() / 2, 1);
                g2.dispose();
            }
        };
        panel.setBackground(BG_DARK);
        panel.setBorder(new EmptyBorder(4, 4, 16, 4));

        // Esquerda: Logo + Título
        JPanel brand = new JPanel(new FlowLayout(FlowLayout.LEFT, 14, 0));
        brand.setOpaque(false);

        if (logo != null) {
            JLabel lblLogo = new JLabel(new ImageIcon(logo.getScaledInstance(52, 52, Image.SCALE_SMOOTH)));
            brand.add(lblLogo);
        }

        JPanel titles = new JPanel();
        titles.setOpaque(false);
        titles.setLayout(new BoxLayout(titles, BoxLayout.Y_AXIS));

        JLabel eyebrow = new JLabel("✦  PET SHOP PREMIUM  •  PAINEL DO SERVIDOR  ✦");
        eyebrow.setFont(FONT_EYEBROW);
        eyebrow.setForeground(GOLD);

        JLabel title = new JLabel("Cantinho do Banho");
        title.setFont(FONT_DISPLAY);
        title.setForeground(TEXT_MAIN);

        titles.add(eyebrow);
        titles.add(Box.createVerticalStrut(2));
        titles.add(title);
        brand.add(titles);

        panel.add(brand, BorderLayout.WEST);

        // Direita: Badge de status
        JPanel right = new JPanel(new FlowLayout(FlowLayout.RIGHT, 0, 12));
        right.setOpaque(false);

        lblStatusBadge = new JLabel("●  SERVIDOR PARADO");
        lblStatusBadge.setFont(new Font("Georgia", Font.BOLD, 11));
        lblStatusBadge.setForeground(TEXT_MUTED);
        lblStatusBadge.setOpaque(true);
        lblStatusBadge.setBackground(BG_CARD);
        lblStatusBadge.setBorder(new CompoundBorder(
                new LineBorder(BORDER_GOLD, 1, true),
                new EmptyBorder(7, 14, 7, 14)
        ));
        right.add(lblStatusBadge);

        panel.add(right, BorderLayout.EAST);
        return panel;
    }

    private JPanel criarCardServidor() {
        GoldCardPanel card = new GoldCardPanel("SERVIDOR & SITE");

        JPanel form = new JPanel(new GridBagLayout());
        form.setOpaque(false);
        GridBagConstraints gc = new GridBagConstraints();
        gc.insets = new Insets(5, 0, 5, 0);
        gc.fill = GridBagConstraints.HORIZONTAL;
        gc.weightx = 1.0;

        txtPort = criarCampoTexto(String.valueOf(config.getPort()));
        txtContextPath = criarCampoTexto(config.getContextPath().isEmpty() ? "/" : config.getContextPath());

        DocumentListener urlListener = new DocumentListener() {
            @Override
            public void insertUpdate(DocumentEvent e) {
                atualizarPreviewUrls();
            }

            @Override
            public void removeUpdate(DocumentEvent e) {
                atualizarPreviewUrls();
            }

            @Override
            public void changedUpdate(DocumentEvent e) {
                atualizarPreviewUrls();
            }
        };
        txtPort.getDocument().addDocumentListener(urlListener);
        txtContextPath.getDocument().addDocumentListener(urlListener);

        adicionarLinhaForm(form, gc, 0, "Porta HTTP do Servidor", txtPort);

        JPanel ctxRow = new JPanel(new BorderLayout(6, 0));
        ctxRow.setOpaque(false);
        ctxRow.add(txtContextPath, BorderLayout.CENTER);

        btnBrowseFolder = new JButton("Pasta...");
        btnBrowseFolder.setToolTipText("Procurar ou criar uma pasta local para os arquivos e configurações");
        btnBrowseFolder.setFont(new Font("Segoe UI", Font.BOLD, 11));
        btnBrowseFolder.setForeground(GOLD);
        btnBrowseFolder.setBackground(BG_INPUT);
        btnBrowseFolder.setFocusPainted(false);
        btnBrowseFolder.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btnBrowseFolder.setBorder(new CompoundBorder(
                new LineBorder(BORDER_GOLD, 1),
                new EmptyBorder(4, 10, 4, 10)
        ));
        btnBrowseFolder.addActionListener(e -> escolherOuCriarPastaLocal());
        ctxRow.add(btnBrowseFolder, BorderLayout.EAST);

        adicionarLinhaForm(form, gc, 2, "Caminho (Context Path) & Pasta Local", ctxRow);

        JPanel localDirRow = new JPanel(new BorderLayout(6, 0));
        localDirRow.setOpaque(false);
        lblLocalDir = new JLabel();
        lblLocalDir.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblLocalDir.setForeground(TEXT_MUTED);
        localDirRow.add(lblLocalDir, BorderLayout.CENTER);

        btnResetFolder = new JButton("Padrão");
        btnResetFolder.setFont(new Font("Segoe UI", Font.PLAIN, 10));
        btnResetFolder.setForeground(TEXT_MUTED);
        btnResetFolder.setBackground(BG_CARD);
        btnResetFolder.setFocusPainted(false);
        btnResetFolder.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btnResetFolder.setBorder(new CompoundBorder(
                new LineBorder(BORDER_GOLD, 1),
                new EmptyBorder(2, 6, 2, 6)
        ));
        btnResetFolder.addActionListener(e -> {
            config.setLocalDir("");
            atualizarLabelPastaLocal();
            appendLog("Pasta local redefinida para o padrão embutido.");
        });
        localDirRow.add(btnResetFolder, BorderLayout.EAST);
        atualizarLabelPastaLocal();

        gc.gridy = 4;
        gc.insets = new Insets(0, 0, 4, 0);
        form.add(localDirRow, gc);

        chkOpenBrowser = new JCheckBox("Abrir o site no navegador ao iniciar", config.isOpenBrowserOnStart());
        chkOpenBrowser.setOpaque(false);
        chkOpenBrowser.setForeground(TEXT_MUTED);
        chkOpenBrowser.setFont(FONT_LABEL);
        chkOpenBrowser.setFocusPainted(false);
        chkOpenBrowser.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        gc.gridy = 5;
        gc.insets = new Insets(6, 0, 6, 0);
        form.add(chkOpenBrowser, gc);

        lblUrlPreview = new JLabel();
        lblUrlPreview.setFont(new Font("Consolas", Font.PLAIN, 11));
        lblUrlPreview.setForeground(GOLD_LIGHT);
        lblUrlPreview.setBorder(new CompoundBorder(
                new LineBorder(BORDER_GOLD, 1),
                new EmptyBorder(8, 10, 8, 10)
        ));
        lblUrlPreview.setOpaque(true);
        lblUrlPreview.setBackground(BG_SURFACE);
        gc.gridy = 6;
        gc.insets = new Insets(4, 0, 0, 0);
        form.add(lblUrlPreview, gc);

        card.addContent(form);
        return card;
    }

    private JPanel criarCardBanco() {
        GoldCardPanel card = new GoldCardPanel("BANCO DE DADOS (MYSQL)");

        JPanel form = new JPanel(new GridBagLayout());
        form.setOpaque(false);
        GridBagConstraints gc = new GridBagConstraints();
        gc.fill = GridBagConstraints.HORIZONTAL;
        gc.weightx = 1.0;

        txtDbHost = criarCampoTexto(config.getDbHost());
        txtDbPort = criarCampoTexto(String.valueOf(config.getDbPort()));
        txtDbName = criarCampoTexto(config.getDbName());
        txtDbUser = criarCampoTexto(config.getDbUser());
        txtDbPass = criarCampoSenha(config.getDbPass());

        // Linha 1: Host + Porta lado a lado
        JPanel hostPortRow = new JPanel(new GridBagLayout());
        hostPortRow.setOpaque(false);
        GridBagConstraints r = new GridBagConstraints();
        r.fill = GridBagConstraints.HORIZONTAL;
        r.gridy = 0;

        r.gridx = 0;
        r.weightx = 0.68;
        r.insets = new Insets(0, 0, 0, 8);
        hostPortRow.add(criarBlocoCampo("Host MySQL", txtDbHost), r);

        r.gridx = 1;
        r.weightx = 0.32;
        r.insets = new Insets(0, 0, 0, 0);
        hostPortRow.add(criarBlocoCampo("Porta", txtDbPort), r);

        gc.gridy = 0;
        gc.insets = new Insets(2, 0, 6, 0);
        form.add(hostPortRow, gc);

        // Linha 2: Nome do Banco + Usuário lado a lado
        JPanel dbUserRow = new JPanel(new GridLayout(1, 2, 8, 0));
        dbUserRow.setOpaque(false);
        dbUserRow.add(criarBlocoCampo("Nome do Banco", txtDbName));
        dbUserRow.add(criarBlocoCampo("Usuário", txtDbUser));

        gc.gridy = 1;
        gc.insets = new Insets(2, 0, 6, 0);
        form.add(dbUserRow, gc);

        // Linha 3: Senha com botão Mostrar/Ocultar
        JPanel passWrap = new JPanel(new BorderLayout(6, 0));
        passWrap.setOpaque(false);
        passWrap.add(txtDbPass, BorderLayout.CENTER);

        JButton btnTogglePass = new JButton("Mostrar");
        btnTogglePass.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        btnTogglePass.setForeground(GOLD);
        btnTogglePass.setBackground(BG_INPUT);
        btnTogglePass.setFocusPainted(false);
        btnTogglePass.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btnTogglePass.setBorder(new CompoundBorder(
                new LineBorder(BORDER_GOLD, 1),
                new EmptyBorder(4, 10, 4, 10)
        ));
        char defaultEcho = txtDbPass.getEchoChar();
        btnTogglePass.addActionListener(e -> {
            if (txtDbPass.getEchoChar() == 0) {
                txtDbPass.setEchoChar(defaultEcho);
                btnTogglePass.setText("Mostrar");
            } else {
                txtDbPass.setEchoChar((char) 0);
                btnTogglePass.setText("Ocultar");
            }
        });
        passWrap.add(btnTogglePass, BorderLayout.EAST);

        gc.gridy = 2;
        gc.insets = new Insets(2, 0, 8, 0);
        form.add(criarBlocoCampo("Senha do MySQL", passWrap), gc);

        // Linha 4: Testar conexão + status
        JPanel testRow = new JPanel(new BorderLayout(10, 0));
        testRow.setOpaque(false);

        btnTestDb = new GoldButton("Testar Conexão", false);
        btnTestDb.setPreferredSize(new Dimension(145, 34));
        btnTestDb.addActionListener(e -> testarConexaoAsync());
        testRow.add(btnTestDb, BorderLayout.WEST);

        lblDbTestStatus = new JLabel(" ");
        lblDbTestStatus.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        lblDbTestStatus.setForeground(TEXT_MUTED);
        testRow.add(lblDbTestStatus, BorderLayout.CENTER);

        gc.gridy = 3;
        gc.insets = new Insets(4, 0, 0, 0);
        form.add(testRow, gc);

        card.addContent(form);
        return card;
    }

    private JPanel criarBarraAcoes() {
        JPanel bar = new JPanel(new FlowLayout(FlowLayout.CENTER, 12, 4));
        bar.setOpaque(false);

        btnStartStop = new GoldButton("▶  INICIAR SERVIDOR", true);
        btnStartStop.setPreferredSize(new Dimension(215, 42));
        btnStartStop.addActionListener(e -> {
            if (serverManager.isRunning()) {
                pararServidorAsync();
            } else {
                iniciarServidorAsync();
            }
        });

        btnOpenSite = new GoldButton("Abrir Site", false);
        btnOpenSite.setPreferredSize(new Dimension(138, 42));
        btnOpenSite.addActionListener(e -> abrirUrl(config.getSiteUrl()));

        btnOpenAdmin = new GoldButton("Acesso Admin", false);
        btnOpenAdmin.setPreferredSize(new Dimension(150, 42));
        btnOpenAdmin.addActionListener(e -> abrirUrl(config.getAdminUrl()));

        btnSaveConfig = new GoldButton("Salvar Config", false);
        btnSaveConfig.setPreferredSize(new Dimension(145, 42));
        btnSaveConfig.addActionListener(e -> salvarConfiguracoes(true));

        bar.add(btnStartStop);
        bar.add(btnOpenSite);
        bar.add(btnOpenAdmin);
        bar.add(btnSaveConfig);
        return bar;
    }

    private JPanel criarPainelLogs() {
        GoldCardPanel card = new GoldCardPanel("CONSOLE & LOGS DO SERVIDOR");

        txtLogs = new JTextArea();
        txtLogs.setEditable(false);
        txtLogs.setBackground(BG_SURFACE);
        txtLogs.setForeground(TEXT_MAIN);
        txtLogs.setFont(FONT_MONO);
        txtLogs.setLineWrap(true);
        txtLogs.setWrapStyleWord(true);
        txtLogs.setBorder(new EmptyBorder(8, 10, 8, 10));

        JScrollPane scroll = new JScrollPane(txtLogs);
        scroll.setBorder(new LineBorder(BORDER_GOLD, 1));
        scroll.setBackground(BG_SURFACE);
        scroll.setPreferredSize(new Dimension(760, 175));

        JPanel headerExtra = new JPanel(new FlowLayout(FlowLayout.RIGHT, 0, 0));
        headerExtra.setOpaque(false);

        JButton btnClear = new JButton("Limpar Log");
        btnClear.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        btnClear.setForeground(TEXT_MUTED);
        btnClear.setBackground(BG_CARD);
        btnClear.setFocusPainted(false);
        btnClear.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        btnClear.setBorder(new CompoundBorder(
                new LineBorder(BORDER_GOLD, 1),
                new EmptyBorder(3, 10, 3, 10)
        ));
        btnClear.addActionListener(e -> txtLogs.setText(""));
        headerExtra.add(btnClear);

        JPanel body = new JPanel(new BorderLayout(0, 6));
        body.setOpaque(false);
        body.add(headerExtra, BorderLayout.NORTH);
        body.add(scroll, BorderLayout.CENTER);

        card.addContent(body);
        return card;
    }

    private boolean lerCamposParaConfig() {
        try {
            int port = Integer.parseInt(txtPort.getText().trim());
            if (port < 1 || port > 65535) {
                throw new NumberFormatException();
            }
            config.setPort(port);
        } catch (NumberFormatException e) {
            mostrarAviso("Porta HTTP inválida. Informe um número entre 1 e 65535.");
            txtPort.requestFocus();
            return false;
        }

        try {
            int dbPort = Integer.parseInt(txtDbPort.getText().trim());
            if (dbPort < 1 || dbPort > 65535) {
                throw new NumberFormatException();
            }
            config.setDbPort(dbPort);
        } catch (NumberFormatException e) {
            mostrarAviso("Porta do MySQL inválida. Informe um número entre 1 e 65535.");
            txtDbPort.requestFocus();
            return false;
        }

        config.setContextPath(txtContextPath.getText());
        config.setDbHost(txtDbHost.getText());
        config.setDbName(txtDbName.getText());
        config.setDbUser(txtDbUser.getText());
        config.setDbPass(new String(txtDbPass.getPassword()));
        config.setOpenBrowserOnStart(chkOpenBrowser.isSelected());
        return true;
    }

    private void salvarConfiguracoes(boolean mostrarFeedback) {
        if (!lerCamposParaConfig()) {
            return;
        }
        try {
            config.save();
            appendLog("Configurações salvas em cantinho-server.properties.");
            if (mostrarFeedback) {
                JOptionPane.showMessageDialog(frame,
                        "Configurações salvas com sucesso!\nNa próxima execução elas serão carregadas automaticamente.",
                        "Cantinho do Banho", JOptionPane.INFORMATION_MESSAGE);
            }
        } catch (Exception ex) {
            appendLog("Erro ao salvar configurações: " + ex.getMessage());
            if (mostrarFeedback) {
                mostrarAviso("Erro ao salvar configurações: " + ex.getMessage());
            }
        }
    }

    private void iniciarServidorAsync() {
        if (!lerCamposParaConfig()) {
            return;
        }
        salvarConfiguracoes(false);

        btnStartStop.setEnabled(false);
        btnStartStop.setText("INICIANDO...");
        setCamposEditaveis(false);

        new SwingWorker<Void, Void>() {
            private Exception erro;

            @Override
            protected Void doInBackground() {
                try {
                    serverManager.start(config);
                } catch (Exception e) {
                    erro = e;
                }
                return null;
            }

            @Override
            protected void done() {
                if (erro != null) {
                    appendLog("FALHA ao iniciar o servidor: " + erro.getMessage());
                    atualizarEstadoUI(false);
                    mostrarAviso("Não foi possível iniciar o servidor:\n" + erro.getMessage());
                } else {
                    atualizarEstadoUI(true);
                    if (config.isOpenBrowserOnStart()) {
                        abrirUrl(config.getSiteUrl());
                    }
                }
            }
        }.execute();
    }

    private void pararServidorAsync() {
        btnStartStop.setEnabled(false);
        btnStartStop.setText("PARANDO...");

        new SwingWorker<Void, Void>() {
            @Override
            protected Void doInBackground() {
                serverManager.stop();
                return null;
            }

            @Override
            protected void done() {
                atualizarEstadoUI(false);
            }
        }.execute();
    }

    private void testarConexaoAsync() {
        if (!lerCamposParaConfig()) {
            return;
        }
        btnTestDb.setEnabled(false);
        lblDbTestStatus.setForeground(GOLD_LIGHT);
        lblDbTestStatus.setText("Testando conexão...");

        new SwingWorker<String, Void>() {
            @Override
            protected String doInBackground() {
                return serverManager.testarConexaoBanco(config);
            }

            @Override
            protected void done() {
                btnTestDb.setEnabled(true);
                try {
                    String resultado = get();
                    boolean ok = resultado.startsWith("OK:");
                    lblDbTestStatus.setForeground(ok ? GREEN : RED);
                    lblDbTestStatus.setText(ok ? "MySQL conectado!" : "Falha na conexão (ver log)");
                    appendLog("[MySQL] " + resultado);
                } catch (Exception e) {
                    lblDbTestStatus.setForeground(RED);
                    lblDbTestStatus.setText("Erro ao testar");
                }
            }
        }.execute();
    }

    private void abrirUrl(String url) {
        try {
            ServerManager.abrirNoNavegador(url);
            appendLog("Abrindo navegador em " + url);
        } catch (Exception e) {
            appendLog("Não foi possível abrir o navegador automaticamente: " + e.getMessage());
            mostrarAviso("Acesse manualmente no navegador:\n" + url);
        }
    }

    private void atualizarEstadoUI(boolean online) {
        btnStartStop.setEnabled(true);
        btnOpenSite.setEnabled(online);
        btnOpenAdmin.setEnabled(online);
        setCamposEditaveis(!online);

        if (online) {
            btnStartStop.setDangerMode(true);
            btnStartStop.setText("■  PARAR SERVIDOR");
            lblStatusBadge.setText("●  ONLINE  •  :" + config.getPort());
            lblStatusBadge.setForeground(GREEN);
            lblStatusBadge.setBorder(new CompoundBorder(
                    new LineBorder(new Color(0x25, 0xD3, 0x66, 120), 1, true),
                    new EmptyBorder(7, 14, 7, 14)
            ));
        } else {
            btnStartStop.setDangerMode(false);
            btnStartStop.setText("▶  INICIAR SERVIDOR");
            lblStatusBadge.setText("●  SERVIDOR PARADO");
            lblStatusBadge.setForeground(TEXT_MUTED);
            lblStatusBadge.setBorder(new CompoundBorder(
                    new LineBorder(BORDER_GOLD, 1, true),
                    new EmptyBorder(7, 14, 7, 14)
            ));
        }
    }

    private void setCamposEditaveis(boolean editavel) {
        txtPort.setEnabled(editavel);
        txtContextPath.setEnabled(editavel);
        if (btnBrowseFolder != null) {
            btnBrowseFolder.setEnabled(editavel);
        }
        if (btnResetFolder != null) {
            btnResetFolder.setEnabled(editavel && !config.getLocalDir().isEmpty());
        }
        txtDbHost.setEnabled(editavel);
        txtDbPort.setEnabled(editavel);
        txtDbName.setEnabled(editavel);
        txtDbUser.setEnabled(editavel);
        txtDbPass.setEnabled(editavel);
    }

    private void escolherOuCriarPastaLocal() {
        File diretorioInicial = !config.getLocalDir().isEmpty()
                ? new File(config.getLocalDir())
                : new File(System.getProperty("user.home"));
        if (!diretorioInicial.isDirectory()) {
            diretorioInicial = new File(System.getProperty("user.home"));
        }

        JFileChooser chooser = new JFileChooser(diretorioInicial);
        chooser.setDialogTitle("Cantinho do Banho — Selecionar ou Criar Pasta Local");
        chooser.setFileSelectionMode(JFileChooser.DIRECTORIES_ONLY);
        chooser.setAcceptAllFileFilterUsed(false);
        chooser.setApproveButtonText("Selecionar Pasta");

        // Atalho explícito dentro do diálogo para criar uma nova pasta no local aberto
        JPanel accessory = new JPanel();
        accessory.setLayout(new BoxLayout(accessory, BoxLayout.Y_AXIS));
        accessory.setBackground(BG_CARD);
        accessory.setBorder(new EmptyBorder(10, 12, 10, 12));

        JLabel tituloAcc = new JLabel("Atalho rápido");
        tituloAcc.setFont(FONT_SECTION);
        tituloAcc.setForeground(GOLD);
        tituloAcc.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel descAcc = new JLabel("<html><body style='width:140px;color:#B8AFA4'>Navegue até o local desejado e clique abaixo para criar uma pasta nova.</body></html>");
        descAcc.setFont(new Font("Segoe UI", Font.PLAIN, 11));
        descAcc.setAlignmentX(Component.LEFT_ALIGNMENT);

        GoldButton btnNovaPasta = new GoldButton("+ Nova Pasta", true);
        btnNovaPasta.setMaximumSize(new Dimension(150, 34));
        btnNovaPasta.setPreferredSize(new Dimension(150, 34));
        btnNovaPasta.setAlignmentX(Component.LEFT_ALIGNMENT);
        btnNovaPasta.addActionListener(ev -> {
            File baseDir = chooser.getSelectedFile();
            if (baseDir == null || !baseDir.isDirectory()) {
                baseDir = chooser.getCurrentDirectory();
            }
            String nomeNova = JOptionPane.showInputDialog(chooser,
                    "Nome da nova pasta em:\n" + baseDir.getAbsolutePath(),
                    "Criar Nova Pasta", JOptionPane.PLAIN_MESSAGE);
            if (nomeNova != null && !nomeNova.trim().isEmpty()) {
                File novaPasta = new File(baseDir, nomeNova.trim());
                if (novaPasta.exists() || novaPasta.mkdirs()) {
                    chooser.rescanCurrentDirectory();
                    chooser.setCurrentDirectory(novaPasta);
                    chooser.setSelectedFile(novaPasta);
                } else {
                    mostrarAviso("Não foi possível criar a pasta:\n" + novaPasta.getAbsolutePath());
                }
            }
        });

        accessory.add(tituloAcc);
        accessory.add(Box.createVerticalStrut(6));
        accessory.add(descAcc);
        accessory.add(Box.createVerticalStrut(12));
        accessory.add(btnNovaPasta);
        chooser.setAccessory(accessory);

        int resultado = chooser.showOpenDialog(frame);
        if (resultado == JFileChooser.APPROVE_OPTION) {
            File escolhida = chooser.getSelectedFile();
            if (escolhida == null) {
                escolhida = chooser.getCurrentDirectory();
            }
            if (escolhida != null) {
                if (!escolhida.exists()) {
                    escolhida.mkdirs();
                }
                config.setLocalDir(escolhida.getAbsolutePath());
                atualizarLabelPastaLocal();
                appendLog("Pasta local definida: " + escolhida.getAbsolutePath());
            }
        }
    }

    private void atualizarLabelPastaLocal() {
        if (lblLocalDir == null) {
            return;
        }
        String dir = config.getLocalDir();
        if (dir.isEmpty()) {
            lblLocalDir.setText("Pasta local: Padrão do aplicativo");
            lblLocalDir.setToolTipText("Usa src/main/webapp (IDE) ou arquivos embutidos no JAR");
            if (btnResetFolder != null) {
                btnResetFolder.setVisible(false);
            }
        } else {
            String exibicao = dir.length() > 38 ? "..." + dir.substring(dir.length() - 35) : dir;
            lblLocalDir.setText("Pasta local: " + exibicao);
            lblLocalDir.setToolTipText(dir);
            if (btnResetFolder != null) {
                btnResetFolder.setVisible(true);
                btnResetFolder.setEnabled(!serverManager.isRunning());
            }
        }
    }

    private void atualizarPreviewUrls() {
        String p = txtPort != null ? txtPort.getText().trim() : String.valueOf(config.getPort());
        if (p.isEmpty()) {
            p = "8080";
        }
        String ctx = ServerConfig.normalizeContextPath(txtContextPath != null ? txtContextPath.getText() : "");
        String base = "http://localhost:" + p + ctx;
        lblUrlPreview.setText("<html>Site: " + base + "/<br>Admin: " + base + "/dashboard/login.html</html>");
    }

    private void appendLog(String line) {
        SwingUtilities.invokeLater(() -> {
            if (txtLogs != null) {
                txtLogs.append(line + "\n");
                txtLogs.setCaretPosition(txtLogs.getDocument().getLength());
            }
        });
    }

    private void encerrarAplicacao() {
        if (serverManager.isRunning()) {
            int opt = JOptionPane.showConfirmDialog(frame,
                    "O servidor do Cantinho do Banho está online.\nDeseja parar o servidor e fechar o painel?",
                    "Encerrar Cantinho do Banho", JOptionPane.YES_NO_OPTION);
            if (opt != JOptionPane.YES_OPTION) {
                return;
            }
            serverManager.stop();
        }
        frame.dispose();
        System.exit(0);
    }

    private void mostrarAviso(String msg) {
        JOptionPane.showMessageDialog(frame, msg, "Cantinho do Banho", JOptionPane.WARNING_MESSAGE);
    }

    private static void adicionarLinhaForm(JPanel form, GridBagConstraints gc, int row, String label, JComponent field) {
        JLabel lbl = new JLabel(label);
        lbl.setFont(FONT_LABEL);
        lbl.setForeground(TEXT_MUTED);
        gc.gridy = row;
        gc.insets = new Insets(4, 0, 2, 0);
        form.add(lbl, gc);

        gc.gridy = row + 1;
        gc.insets = new Insets(0, 0, 6, 0);
        form.add(field, gc);
    }

    private static JPanel criarBlocoCampo(String label, JComponent field) {
        JPanel p = new JPanel(new BorderLayout(0, 3));
        p.setOpaque(false);
        JLabel lbl = new JLabel(label);
        lbl.setFont(FONT_LABEL);
        lbl.setForeground(TEXT_MUTED);
        p.add(lbl, BorderLayout.NORTH);
        p.add(field, BorderLayout.CENTER);
        return p;
    }

    private static JTextField criarCampoTexto(String value) {
        JTextField field = new JTextField(value);
        estilizarCampo(field);
        return field;
    }

    private static JPasswordField criarCampoSenha(String value) {
        JPasswordField field = new JPasswordField(value);
        estilizarCampo(field);
        return field;
    }

    private static void estilizarCampo(JTextField field) {
        field.setBackground(BG_INPUT);
        field.setForeground(TEXT_MAIN);
        field.setCaretColor(GOLD);
        field.setFont(FONT_INPUT);
        field.setBorder(new CompoundBorder(
                new LineBorder(BORDER_GOLD, 1),
                new EmptyBorder(6, 10, 6, 10)
        ));
        field.addFocusListener(new FocusAdapter() {
            @Override
            public void focusGained(FocusEvent e) {
                field.setBorder(new CompoundBorder(
                        new LineBorder(GOLD, 1),
                        new EmptyBorder(6, 10, 6, 10)
                ));
            }

            @Override
            public void focusLost(FocusEvent e) {
                field.setBorder(new CompoundBorder(
                        new LineBorder(BORDER_GOLD, 1),
                        new EmptyBorder(6, 10, 6, 10)
                ));
            }
        });
    }

    private static Image carregarLogo() {
        try {
            File devLogo = new File("src/main/webapp/imagens/logo-icon.png");
            if (devLogo.isFile()) {
                return ImageIO.read(devLogo);
            }
            try (InputStream is = LauncherGui.class.getResourceAsStream("/webapp/imagens/logo-icon.png")) {
                if (is != null) {
                    return ImageIO.read(is);
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private static void configurarLookAndFeel() {
        try {
            UIManager.setLookAndFeel(UIManager.getCrossPlatformLookAndFeelClassName());
            UIManager.put("OptionPane.background", BG_CARD);
            UIManager.put("Panel.background", BG_CARD);
            UIManager.put("OptionPane.messageForeground", TEXT_MAIN);
        } catch (Exception ignored) {
        }
    }

    /**
     * Card escuro com borda dourada sutil e linha gradiente dourada no topo (igual ao site).
     */
    private static class GoldCardPanel extends JPanel {

        private final JPanel contentHolder;

        GoldCardPanel(String titulo) {
            setLayout(new BorderLayout(0, 10));
            setOpaque(false);
            setBorder(new EmptyBorder(16, 18, 16, 18));

            JLabel lblTitulo = new JLabel("✦  " + titulo);
            lblTitulo.setFont(FONT_SECTION);
            lblTitulo.setForeground(GOLD);
            add(lblTitulo, BorderLayout.NORTH);

            contentHolder = new JPanel(new BorderLayout());
            contentHolder.setOpaque(false);
            add(contentHolder, BorderLayout.CENTER);
        }

        void addContent(Component comp) {
            contentHolder.add(comp, BorderLayout.CENTER);
        }

        @Override
        protected void paintComponent(Graphics g) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

            RoundRectangle2D rr = new RoundRectangle2D.Double(0.5, 0.5, getWidth() - 1, getHeight() - 1, 16, 16);
            g2.setColor(BG_CARD);
            g2.fill(rr);

            g2.setColor(BORDER_GOLD);
            g2.draw(rr);

            // Linha dourada suave no topo (assinatura visual do site)
            int w = getWidth();
            g2.setPaint(new GradientPaint(16, 1, new Color(201, 169, 110, 0), w / 2f, 1, GOLD));
            g2.fillRect(16, 1, w / 2 - 16, 2);
            g2.setPaint(new GradientPaint(w / 2f, 1, GOLD, w - 16, 1, new Color(201, 169, 110, 0)));
            g2.fillRect(w / 2, 1, w / 2 - 16, 2);

            g2.dispose();
            super.paintComponent(g);
        }
    }

    /**
     * Botão pill dourado no estilo dos botões do site (.btn-hero-solid / .btn-hero-outline).
     */
    private static class GoldButton extends JButton {

        private final boolean solid;
        private boolean hovered;
        private boolean danger;

        GoldButton(String text, boolean solid) {
            super(text);
            this.solid = solid;
            setFont(FONT_BTN);
            setFocusPainted(false);
            setBorderPainted(false);
            setContentAreaFilled(false);
            setOpaque(false);
            setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
            addMouseListener(new MouseAdapter() {
                @Override
                public void mouseEntered(MouseEvent e) {
                    if (isEnabled()) {
                        hovered = true;
                        repaint();
                    }
                }

                @Override
                public void mouseExited(MouseEvent e) {
                    hovered = false;
                    repaint();
                }
            });
        }

        void setDangerMode(boolean danger) {
            this.danger = danger;
            repaint();
        }

        @Override
        protected void paintComponent(Graphics g) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

            int w = getWidth();
            int h = getHeight();
            RoundRectangle2D pill = new RoundRectangle2D.Double(1, 1, w - 2, h - 2, h - 2, h - 2);

            if (!isEnabled()) {
                g2.setColor(new Color(0x1E, 0x1E, 0x1E));
                g2.fill(pill);
                g2.setColor(new Color(0x38, 0x33, 0x2B));
                g2.draw(pill);
                setForeground(new Color(0x6E, 0x67, 0x5E));
            } else if (danger) {
                g2.setColor(hovered ? new Color(0xE8, 0x45, 0x55) : RED);
                g2.fill(pill);
                setForeground(Color.WHITE);
            } else if (solid) {
                Color top = hovered ? GOLD_LIGHT : GOLD;
                Color bot = hovered ? GOLD : GOLD_DARK;
                g2.setPaint(new GradientPaint(0, 0, top, 0, h, bot));
                g2.fill(pill);
                setForeground(BG_DARK);
            } else {
                g2.setColor(hovered ? new Color(0x2B, 0x24, 0x17) : new Color(0x16, 0x14, 0x10));
                g2.fill(pill);
                g2.setColor(hovered ? GOLD_LIGHT : GOLD);
                g2.draw(pill);
                setForeground(hovered ? GOLD_LIGHT : GOLD);
            }

            g2.dispose();
            super.paintComponent(g);
        }
    }
}
