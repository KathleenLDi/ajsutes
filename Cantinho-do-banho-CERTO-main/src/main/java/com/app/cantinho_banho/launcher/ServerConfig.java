package com.app.cantinho_banho.launcher;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Properties;

public class ServerConfig {

    private static final String CONFIG_FILE_NAME = "cantinho-server.properties";

    private int port = 8080;
    private String contextPath = "";
    private String localDir = "";
    private String dbHost = "localhost";
    private int dbPort = 3306;
    private String dbName = "cantinho_do_banho";
    private String dbUser = "root";
    private String dbPass = "";
    private boolean openBrowserOnStart = true;

    public static ServerConfig load() {
        ServerConfig cfg = new ServerConfig();

        // 1. Carrega do arquivo local (se existir)
        File file = new File(CONFIG_FILE_NAME);
        if (file.isFile()) {
            Properties props = new Properties();
            try (FileInputStream fis = new FileInputStream(file)) {
                props.load(fis);
                cfg.setPort(parseIntOrDefault(props.getProperty("server.port"), cfg.port));
                cfg.setContextPath(props.getProperty("server.contextPath", cfg.contextPath));
                cfg.setLocalDir(props.getProperty("server.localDir", cfg.localDir));
                cfg.setDbHost(props.getProperty("db.host", cfg.dbHost));
                cfg.setDbPort(parseIntOrDefault(props.getProperty("db.port"), cfg.dbPort));
                cfg.setDbName(props.getProperty("db.name", cfg.dbName));
                cfg.setDbUser(props.getProperty("db.user", cfg.dbUser));
                cfg.setDbPass(props.getProperty("db.pass", cfg.dbPass));
                cfg.setOpenBrowserOnStart(Boolean.parseBoolean(
                        props.getProperty("app.openBrowser", String.valueOf(cfg.openBrowserOnStart))));
            } catch (IOException ignored) {
            }
        }

        // 2. Sobrescreve com variáveis de ambiente ou propriedades JVM (-D)
        String envPort = readPropOrEnv("server.port", "PORT");
        if (envPort != null) {
            cfg.setPort(parseIntOrDefault(envPort, cfg.port));
        }

        String envCtx = readPropOrEnv("server.contextPath", "CONTEXT_PATH");
        if (envCtx != null) {
            cfg.setContextPath(envCtx);
        }

        String envLocalDir = readPropOrEnv("server.localDir", "LOCAL_DIR");
        if (envLocalDir != null && !envLocalDir.trim().isEmpty()) {
            cfg.setLocalDir(envLocalDir.trim());
        }

        String envHost = readPropOrEnv("db.host", "DB_HOST");
        if (envHost != null && !envHost.trim().isEmpty()) {
            cfg.setDbHost(envHost.trim());
        }

        String envDbPort = readPropOrEnv("db.port", "DB_PORT");
        if (envDbPort != null) {
            cfg.setDbPort(parseIntOrDefault(envDbPort, cfg.dbPort));
        }

        String envDbName = readPropOrEnv("db.name", "DB_NAME");
        if (envDbName != null && !envDbName.trim().isEmpty()) {
            cfg.setDbName(envDbName.trim());
        }

        String envDbUser = readPropOrEnv("db.user", "DB_USER");
        if (envDbUser != null && !envDbUser.trim().isEmpty()) {
            cfg.setDbUser(envDbUser.trim());
        }

        String envDbPass = readPropOrEnv("db.pass", "DB_PASS");
        if (envDbPass != null) {
            cfg.setDbPass(envDbPass);
        }

        return cfg;
    }

    public void save() throws IOException {
        Properties props = new Properties();
        props.setProperty("server.port", String.valueOf(port));
        props.setProperty("server.contextPath", normalizeContextPath(contextPath));
        props.setProperty("server.localDir", localDir != null ? localDir : "");
        props.setProperty("db.host", dbHost);
        props.setProperty("db.port", String.valueOf(dbPort));
        props.setProperty("db.name", dbName);
        props.setProperty("db.user", dbUser);
        props.setProperty("db.pass", dbPass != null ? dbPass : "");
        props.setProperty("app.openBrowser", String.valueOf(openBrowserOnStart));

        try (FileOutputStream fos = new FileOutputStream(CONFIG_FILE_NAME)) {
            props.store(fos, "Configuracoes do Servidor Cantinho do Banho");
        }
        if (localDir != null && !localDir.trim().isEmpty()) {
            File dir = new File(localDir.trim());
            if (dir.isDirectory()) {
                try (FileOutputStream fos = new FileOutputStream(new File(dir, CONFIG_FILE_NAME))) {
                    props.store(fos, "Configuracoes do Servidor Cantinho do Banho");
                } catch (IOException ignored) {
                }
            }
        }
    }

    public String getJdbcUrl() {
        String customUrl = readPropOrEnv("db.url", "DB_URL");
        if (customUrl != null && !customUrl.trim().isEmpty()) {
            return customUrl.trim();
        }
        return "jdbc:mysql://" + dbHost + ":" + dbPort + "/" + dbName
                + "?serverTimezone=America/Sao_Paulo&useSSL=false&allowPublicKeyRetrieval=true";
    }

    public String getBaseUrl() {
        return "http://localhost:" + port + normalizeContextPath(contextPath);
    }

    public String getSiteUrl() {
        return getBaseUrl() + "/";
    }

    public String getAdminUrl() {
        return getBaseUrl() + "/dashboard/login.html";
    }

    public String getWebSocketUrl() {
        return "ws://localhost:" + port + normalizeContextPath(contextPath) + "/ws/notificacoes";
    }

    public static String normalizeContextPath(String raw) {
        if (raw == null) {
            return "";
        }
        String trimmed = raw.trim();
        if (trimmed.isEmpty() || "/".equals(trimmed)) {
            return "";
        }
        // Evita que um caminho físico do Windows (ex: C:\pasta) quebre o contextPath do Tomcat
        if (trimmed.contains("\\") || trimmed.contains(":")) {
            return "";
        }
        if (!trimmed.startsWith("/")) {
            trimmed = "/" + trimmed;
        }
        while (trimmed.endsWith("/") && trimmed.length() > 1) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        return "/".equals(trimmed) ? "" : trimmed;
    }

    private static String readPropOrEnv(String propKey, String envKey) {
        String val = System.getProperty(propKey);
        if (val != null) {
            return val;
        }
        return System.getenv(envKey);
    }

    private static int parseIntOrDefault(String value, int fallback) {
        if (value == null || value.trim().isEmpty()) {
            return fallback;
        }
        try {
            int parsed = Integer.parseInt(value.trim());
            return parsed > 0 && parsed <= 65535 ? parsed : fallback;
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    public int getPort() {
        return port;
    }

    public void setPort(int port) {
        this.port = port;
    }

    public String getContextPath() {
        return normalizeContextPath(contextPath);
    }

    public void setContextPath(String contextPath) {
        this.contextPath = normalizeContextPath(contextPath);
    }

    public String getLocalDir() {
        return localDir != null ? localDir : "";
    }

    public void setLocalDir(String localDir) {
        this.localDir = localDir != null ? localDir.trim() : "";
    }

    public String getDbHost() {
        return dbHost;
    }

    public void setDbHost(String dbHost) {
        this.dbHost = dbHost != null && !dbHost.trim().isEmpty() ? dbHost.trim() : "localhost";
    }

    public int getDbPort() {
        return dbPort;
    }

    public void setDbPort(int dbPort) {
        this.dbPort = dbPort;
    }

    public String getDbName() {
        return dbName;
    }

    public void setDbName(String dbName) {
        this.dbName = dbName != null && !dbName.trim().isEmpty() ? dbName.trim() : "cantinho_do_banho";
    }

    public String getDbUser() {
        return dbUser;
    }

    public void setDbUser(String dbUser) {
        this.dbUser = dbUser != null ? dbUser.trim() : "";
    }

    public String getDbPass() {
        return dbPass;
    }

    public void setDbPass(String dbPass) {
        this.dbPass = dbPass != null ? dbPass : "";
    }

    public boolean isOpenBrowserOnStart() {
        return openBrowserOnStart;
    }

    public void setOpenBrowserOnStart(boolean openBrowserOnStart) {
        this.openBrowserOnStart = openBrowserOnStart;
    }
}
