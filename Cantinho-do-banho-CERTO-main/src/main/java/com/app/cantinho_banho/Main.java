package com.app.cantinho_banho;

import com.app.cantinho_banho.launcher.LauncherCli;
import com.app.cantinho_banho.launcher.LauncherGui;
import com.app.cantinho_banho.launcher.ServerConfig;
import com.app.cantinho_banho.launcher.ServerManager;
import java.awt.GraphicsEnvironment;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

public class Main {

    public static void main(String[] args) throws Exception {
        ServerConfig config = ServerConfig.load();
        ServerManager serverManager = new ServerManager();

        String modo = detectarModoPorParametro(args);
        BufferedReader sharedReader = null;

        if (modo == null) {
            sharedReader = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
            modo = perguntarModoNoTerminal(sharedReader);
        }

        if (modo == null) {
            System.exit(0);
            return;
        }

        if ("server".equals(modo)) {
            serverManager.setLogger(System.out::println);
            serverManager.start(config);
            Thread.currentThread().join();
            return;
        }

        if ("gui".equals(modo)) {
            if (GraphicsEnvironment.isHeadless()) {
                System.out.println("Ambiente sem interface gráfica detectado (headless). Abrindo no modo Terminal...");
                new LauncherCli(config, serverManager, sharedReader).run();
            } else {
                new LauncherGui(config, serverManager).show();
            }
        } else {
            new LauncherCli(config, serverManager, sharedReader).run();
        }
    }

    private static String detectarModoPorParametro(String[] args) {
        String prop = System.getProperty("app.mode");
        if (prop == null) {
            prop = System.getenv("APP_MODE");
        }
        if (prop != null) {
            String p = prop.trim().toLowerCase();
            if ("gui".equals(p) || "interface".equals(p)) {
                return "gui";
            }
            if ("cli".equals(p) || "terminal".equals(p)) {
                return "cli";
            }
            if ("server".equals(p) || "auto".equals(p) || "headless".equals(p)) {
                return "server";
            }
        }
        if (args != null) {
            for (String arg : args) {
                if ("--gui".equalsIgnoreCase(arg) || "--interface".equalsIgnoreCase(arg)) {
                    return "gui";
                }
                if ("--cli".equalsIgnoreCase(arg) || "--terminal".equalsIgnoreCase(arg)) {
                    return "cli";
                }
                if ("--server".equalsIgnoreCase(arg) || "--auto".equalsIgnoreCase(arg)) {
                    return "server";
                }
            }
        }
        return null;
    }

    private static String perguntarModoNoTerminal(BufferedReader reader) {

        while (true) {
            System.out.println();
            System.out.println("============================================================");
            System.out.println("            CANTINHO DO BANHO — INICIALIZADOR");
            System.out.println("============================================================");
            System.out.println("  Como deseja executar o Cantinho do Banho?");
            System.out.println("    [1] Interface Gráfica (Visual Cantinho do Banho)");
            System.out.println("    [2] Terminal (Menu interativo no console)");
            System.out.println("    [0] Sair");
            System.out.println("------------------------------------------------------------");
            System.out.print("  Escolha [1/2/0]: ");
            System.out.flush();

            try {
                String line = reader.readLine();
                if (line == null) {
                    // Sem entrada padrão (ex: duplo clique via javaw sem console)
                    if (!GraphicsEnvironment.isHeadless()) {
                        return LauncherGui.perguntarModoDialogo();
                    }
                    return null;
                }

                String resp = line.trim().toLowerCase();
                if ("1".equals(resp) || "gui".equals(resp) || "interface".equals(resp)) {
                    return "gui";
                }
                if ("2".equals(resp) || "cli".equals(resp) || "terminal".equals(resp)) {
                    return "cli";
                }
                if ("0".equals(resp) || "sair".equals(resp)) {
                    return null;
                }

                System.out.println("  Opção inválida. Digite 1 para Interface, 2 para Terminal ou 0 para Sair.");
            } catch (Exception e) {
                return GraphicsEnvironment.isHeadless() ? "cli" : "gui";
            }
        }
    }
}
