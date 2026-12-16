package com.app.cantinho_banho.launcher;

import com.app.cantinho_banho.Main;
import com.app.cantinho_banho.dao.JPAUtil;
import com.app.cantinho_banho.websocket.AtualizacaoWebSocket;
import java.awt.Desktop;
import java.io.File;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.JarURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;
import java.util.jar.JarEntry;
import java.util.jar.JarFile;
import javax.servlet.MultipartConfigElement;
import javax.servlet.ServletContainerInitializer;
import javax.servlet.ServletContext;
import javax.servlet.ServletException;
import javax.servlet.annotation.MultipartConfig;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.websocket.DeploymentException;
import javax.websocket.server.ServerContainer;
import org.apache.catalina.Context;
import org.apache.catalina.Wrapper;
import org.apache.catalina.startup.Tomcat;
import org.apache.tomcat.websocket.server.WsSci;

public class ServerManager {

    private static final String CONTROLLERS_PACKAGE = "com.app.cantinho_banho.controller";
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm:ss");

    private Tomcat tomcat;
    private Path tempBaseDir;
    private volatile boolean running;
    private int servletsRegistradas;
    private File docBaseAtual;
    private Consumer<String> logger = System.out::println;

    public ServerManager() {
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            if (running) {
                stop();
            }
        }));
    }

    public void setLogger(Consumer<String> logger) {
        this.logger = logger != null ? logger : System.out::println;
    }

    private void log(String msg) {
        logger.accept("[" + LocalTime.now().format(TIME_FMT) + "] " + msg);
    }

    public synchronized boolean isRunning() {
        return running;
    }

    public int getServletsRegistradas() {
        return servletsRegistradas;
    }

    public File getDocBaseAtual() {
        return docBaseAtual;
    }

    public synchronized void start(ServerConfig config) throws Exception {
        if (running) {
            log("Servidor já está em execução em " + config.getSiteUrl());
            return;
        }

        log("Aplicando configurações do banco de dados...");
        JPAUtil.configure(config.getJdbcUrl(), config.getDbUser(), config.getDbPass());

        tempBaseDir = Files.createTempDirectory("cantinho-tomcat-");
        docBaseAtual = resolverDocBase(config, tempBaseDir);

        log("Inicializando Apache Tomcat Embutido na porta " + config.getPort() + "...");
        tomcat = new Tomcat();
        tomcat.setBaseDir(tempBaseDir.toAbsolutePath().toString());
        tomcat.setPort(config.getPort());
        tomcat.getConnector();

        String ctxPath = config.getContextPath();
        Context ctx = tomcat.addContext(ctxPath, docBaseAtual.getAbsolutePath());
        ctx.setSessionTimeout(30);
        ctx.addWelcomeFile("index.html");

        registrarMimeTypes(ctx);

        Wrapper defaultServlet = Tomcat.addServlet(ctx, "default", "org.apache.catalina.servlets.DefaultServlet");
        defaultServlet.addInitParameter("debug", "0");
        defaultServlet.addInitParameter("listings", "false");
        defaultServlet.setLoadOnStartup(1);
        ctx.addServletMappingDecoded("/", "default");

        servletsRegistradas = registrarServlets(ctx);

        ctx.addServletContainerInitializer(new WsSci(), null);
        ctx.addServletContainerInitializer(new ServletContainerInitializer() {
            @Override
            public void onStartup(Set<Class<?>> c, ServletContext servletContext) throws ServletException {
                ServerContainer container = (ServerContainer) servletContext.getAttribute(
                        "javax.websocket.server.ServerContainer");
                if (container != null) {
                    try {
                        container.addEndpoint(AtualizacaoWebSocket.class);
                    } catch (DeploymentException e) {
                        throw new ServletException("Falha ao registrar endpoint WebSocket", e);
                    }
                }
            }
        }, null);

        try {
            tomcat.start();
            running = true;
            log("Servidor ONLINE!");
            log("Site:      " + config.getSiteUrl());
            log("Admin:     " + config.getAdminUrl());
            log("WebSocket: " + config.getWebSocketUrl());
            log("Servlets:  " + servletsRegistradas + " registradas | Webapp: " + docBaseAtual.getAbsolutePath());
        } catch (Exception e) {
            limparRecursos();
            throw e;
        }
    }

    public synchronized void stop() {
        if (!running && tomcat == null) {
            return;
        }
        log("Encerrando servidor Tomcat...");
        limparRecursos();
        JPAUtil.close();
        log("Servidor parado com segurança.");
    }

    public String testarConexaoBanco(ServerConfig config) {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
            DriverManager.setLoginTimeout(5);
            try (Connection conn = DriverManager.getConnection(
                    config.getJdbcUrl(), config.getDbUser(), config.getDbPass())) {
                if (conn != null && !conn.isClosed()) {
                    return "OK: Conexão com MySQL (" + config.getDbHost() + ":" + config.getDbPort()
                            + "/" + config.getDbName() + ") bem-sucedida!";
                }
            }
            return "ERRO: Não foi possível estabelecer conexão com o MySQL.";
        } catch (Exception e) {
            return "ERRO: " + e.getMessage();
        }
    }

    public static void abrirNoNavegador(String url) throws Exception {
        if (Desktop.isDesktopSupported() && Desktop.getDesktop().isSupported(Desktop.Action.BROWSE)) {
            Desktop.getDesktop().browse(new URI(url));
        } else {
            String os = System.getProperty("os.name", "").toLowerCase();
            if (os.contains("win")) {
                new ProcessBuilder("rundll32", "url.dll,FileProtocolHandler", url).start();
            } else {
                throw new UnsupportedOperationException("Navegador automático não suportado neste ambiente. Acesse: " + url);
            }
        }
    }

    private void limparRecursos() {
        running = false;
        if (tomcat != null) {
            try {
                tomcat.stop();
            } catch (Exception ignored) {
            }
            try {
                tomcat.destroy();
            } catch (Exception ignored) {
            }
            tomcat = null;
        }
        if (tempBaseDir != null) {
            deletarDiretorioSilencioso(tempBaseDir.toFile());
            tempBaseDir = null;
        }
    }

    private static File resolverDocBase(ServerConfig config, Path tempBaseDir) throws Exception {
        // 1. Se o usuário escolheu/criou uma pasta local na interface, utiliza essa pasta
        String localDir = config != null ? config.getLocalDir() : "";
        if (localDir != null && !localDir.trim().isEmpty()) {
            File customDir = new File(localDir.trim());
            if (!customDir.exists()) {
                customDir.mkdirs();
            }
            if (customDir.isDirectory()) {
                if (!new File(customDir, "index.html").isFile()) {
                    popularPastaWebapp(customDir.toPath());
                }
                return customDir.getCanonicalFile();
            }
        }

        // 2. Modo desenvolvimento (IDE / pasta do projeto)
        File devWebapp = new File("src/main/webapp");
        if (new File(devWebapp, "index.html").isFile()) {
            return devWebapp.getCanonicalFile();
        }

        // 3. Modo JAR executável: extrai /webapp empacotado dentro do JAR para diretório temporário
        Path extractedWebapp = tempBaseDir.resolve("webapp");
        Files.createDirectories(extractedWebapp);
        popularPastaWebapp(extractedWebapp);
        if (new File(extractedWebapp.toFile(), "index.html").isFile()) {
            return extractedWebapp.toFile();
        }

        throw new IllegalStateException("Pasta webapp (index.html) não encontrada no projeto nem no JAR.");
    }

    private static void popularPastaWebapp(Path destino) throws Exception {
        File devWebapp = new File("src/main/webapp");
        if (new File(devWebapp, "index.html").isFile()) {
            copiarDiretorio(devWebapp.toPath(), destino);
            return;
        }

        URL codeSourceUrl = Main.class.getProtectionDomain().getCodeSource().getLocation();
        File codeSourceFile = new File(codeSourceUrl.toURI());

        if (codeSourceFile.isFile()) {
            try (JarFile jar = new JarFile(codeSourceFile)) {
                Enumeration<JarEntry> entries = jar.entries();
                while (entries.hasMoreElements()) {
                    JarEntry entry = entries.nextElement();
                    String name = entry.getName();
                    if (!name.startsWith("webapp/") || entry.isDirectory()) {
                        continue;
                    }
                    String relative = name.substring("webapp/".length());
                    Path target = destino.resolve(relative).normalize();
                    if (!target.startsWith(destino)) {
                        continue;
                    }
                    Files.createDirectories(target.getParent());
                    try (InputStream is = jar.getInputStream(entry);
                         OutputStream os = Files.newOutputStream(target)) {
                        byte[] buf = new byte[8192];
                        int len;
                        while ((len = is.read(buf)) != -1) {
                            os.write(buf, 0, len);
                        }
                    }
                }
            }
            return;
        }

        File classesWebapp = new File(codeSourceFile, "webapp");
        if (new File(classesWebapp, "index.html").isFile()) {
            copiarDiretorio(classesWebapp.toPath(), destino);
        }
    }

    private static void copiarDiretorio(Path origem, Path destino) throws Exception {
        Files.walk(origem).forEach(src -> {
            try {
                Path rel = origem.relativize(src);
                String relStr = rel.toString().replace('\\', '/');
                if (relStr.startsWith("WEB-INF") || relStr.startsWith("META-INF")) {
                    return;
                }
                Path dst = destino.resolve(rel);
                if (Files.isDirectory(src)) {
                    Files.createDirectories(dst);
                } else {
                    Files.createDirectories(dst.getParent());
                    Files.copy(src, dst, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                }
            } catch (Exception ignored) {
            }
        });
    }

    private static int registrarServlets(Context ctx) throws Exception {
        List<Class<?>> classes = listarClassesDoPacote(CONTROLLERS_PACKAGE);
        int count = 0;

        for (Class<?> clazz : classes) {
            if (!HttpServlet.class.isAssignableFrom(clazz)) {
                continue;
            }
            WebServlet annotation = clazz.getAnnotation(WebServlet.class);
            if (annotation == null) {
                continue;
            }

            String[] patterns = annotation.urlPatterns().length > 0
                    ? annotation.urlPatterns()
                    : annotation.value();
            if (patterns.length == 0) {
                continue;
            }

            String servletName = annotation.name().isEmpty() ? clazz.getSimpleName() : annotation.name();
            Wrapper wrapper = Tomcat.addServlet(ctx, servletName, clazz.getName());

            MultipartConfig mc = clazz.getAnnotation(MultipartConfig.class);
            if (mc != null) {
                wrapper.setMultipartConfigElement(new MultipartConfigElement(mc));
            }

            for (String pattern : patterns) {
                ctx.addServletMappingDecoded(pattern, servletName);
            }
            count++;
        }
        return count;
    }

    private static List<Class<?>> listarClassesDoPacote(String packageName) throws Exception {
        String path = packageName.replace('.', '/');
        ClassLoader cl = Thread.currentThread().getContextClassLoader();
        List<Class<?>> result = new ArrayList<>();

        Enumeration<URL> resources = cl.getResources(path);
        while (resources.hasMoreElements()) {
            URL url = resources.nextElement();
            String protocol = url.getProtocol();

            if ("file".equals(protocol)) {
                File dir = new File(url.toURI());
                File[] files = dir.listFiles((d, name) -> name.endsWith(".class") && !name.contains("$"));
                if (files != null) {
                    for (File f : files) {
                        String className = packageName + "." + f.getName().substring(0, f.getName().length() - 6);
                        result.add(Class.forName(className, false, cl));
                    }
                }
            } else if ("jar".equals(protocol)) {
                JarURLConnection conn = (JarURLConnection) url.openConnection();
                JarFile jar = conn.getJarFile();
                for (JarEntry entry : Collections.list(jar.entries())) {
                    String name = entry.getName();
                    if (name.startsWith(path + "/") && name.endsWith(".class") && !name.contains("$")) {
                        String className = name.substring(0, name.length() - 6).replace('/', '.');
                        result.add(Class.forName(className, false, cl));
                    }
                }
            }
        }
        return result;
    }

    private static void registrarMimeTypes(Context ctx) {
        ctx.addMimeMapping("html", "text/html;charset=UTF-8");
        ctx.addMimeMapping("htm", "text/html;charset=UTF-8");
        ctx.addMimeMapping("css", "text/css;charset=UTF-8");
        ctx.addMimeMapping("js", "application/javascript;charset=UTF-8");
        ctx.addMimeMapping("json", "application/json;charset=UTF-8");
        ctx.addMimeMapping("png", "image/png");
        ctx.addMimeMapping("jpg", "image/jpeg");
        ctx.addMimeMapping("jpeg", "image/jpeg");
        ctx.addMimeMapping("gif", "image/gif");
        ctx.addMimeMapping("svg", "image/svg+xml");
        ctx.addMimeMapping("ico", "image/x-icon");
        ctx.addMimeMapping("woff", "font/woff");
        ctx.addMimeMapping("woff2", "font/woff2");
        ctx.addMimeMapping("ttf", "font/ttf");
        ctx.addMimeMapping("pdf", "application/pdf");
    }

    private static void deletarDiretorioSilencioso(File dir) {
        if (dir == null || !dir.exists()) {
            return;
        }
        File[] children = dir.listFiles();
        if (children != null) {
            for (File child : children) {
                deletarDiretorioSilencioso(child);
            }
        }
        dir.delete();
    }
}
