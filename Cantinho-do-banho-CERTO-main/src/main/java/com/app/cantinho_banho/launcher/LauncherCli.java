package com.app.cantinho_banho.launcher;

import java.awt.GraphicsEnvironment;
import java.io.BufferedReader;
import java.io.Console;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

public class LauncherCli {

    private final ServerConfig config;
    private final ServerManager serverManager;
    private final BufferedReader reader;

    public LauncherCli(ServerConfig config, ServerManager serverManager) {
        this(config, serverManager, null);
    }

    public LauncherCli(ServerConfig config, ServerManager serverManager, BufferedReader reader) {
        this.config = config;
        this.serverManager = serverManager;
        this.reader = (reader != null)
                ? reader
                : new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
    }

    public void run() {
        serverManager.setLogger(System.out::println);

        while (true) {
            imprimirMenu();
            String opcao = lerLinha("Escolha uma opção: ");
            if (opcao == null) {
                encerrar();
                return;
            }

            switch (opcao.trim()) {
                case "1":
                    alternarServidor();
                    break;
                case "2":
                    abrirNavegador(config.getSiteUrl(), "Site");
                    break;
                case "3":
                    abrirNavegador(config.getAdminUrl(), "Painel Admin");
                    break;
                case "4":
                    configurarPorta();
                    break;
                case "5":
                    configurarContextPath();
                    break;
                case "6":
                    configurarBancoDados();
                    break;
                case "7":
                    System.out.println("\nTestando conexão com MySQL...");
                    System.out.println(serverManager.testarConexaoBanco(config));
                    pausar();
                    break;
                case "8":
                    salvarConfiguracoes();
                    pausar();
                    break;
                case "9":
                    if (GraphicsEnvironment.isHeadless()) {
                        System.out.println("Ambiente sem interface gráfica (headless).");
                        pausar();
                    } else {
                        System.out.println("Abrindo Interface Gráfica do Cantinho do Banho...");
                        new LauncherGui(config, serverManager).show();
                        return;
                    }
                    break;
                case "0":
                    encerrar();
                    return;
                default:
                    System.out.println("Opção inválida. Tente novamente.");
                    break;
            }
        }
    }

    private void imprimirMenu() {
        boolean online = serverManager.isRunning();
        String status = online ? "ONLINE (" + config.getSiteUrl() + ")" : "PARADO";
        String senhaMask = (config.getDbPass() == null || config.getDbPass().isEmpty()) ? "(vazia)" : "********";
        String ctxExib = config.getContextPath().isEmpty() ? "/ (raiz)" : config.getContextPath();

        System.out.println();
        System.out.println("============================================================");
        System.out.println("           CANTINHO DO BANHO — MENU DO SERVIDOR");
        System.out.println("============================================================");
        System.out.println("  Status:       " + status);
        System.out.println("  Porta HTTP:   " + config.getPort());
        System.out.println("  Context Path: " + ctxExib);
        System.out.println("  MySQL:        " + config.getDbHost() + ":" + config.getDbPort() + "/" + config.getDbName());
        System.out.println("  Usuário DB:   " + config.getDbUser() + " | Senha: " + senhaMask);
        if (online) {
            System.out.println("  Site:         " + config.getSiteUrl());
            System.out.println("  Admin:        " + config.getAdminUrl());
            System.out.println("  WebSocket:    " + config.getWebSocketUrl());
        }
        System.out.println("------------------------------------------------------------");
        System.out.println("  [1] " + (online ? "Parar Servidor" : "Iniciar Servidor"));
        System.out.println("  [2] Abrir Site no Navegador");
        System.out.println("  [3] Abrir Painel Admin no Navegador");
        System.out.println("  [4] Configurar Porta HTTP");
        System.out.println("  [5] Configurar Caminho (Context Path)");
        System.out.println("  [6] Configurar Banco de Dados (MySQL)");
        System.out.println("  [7] Testar Conexão com o MySQL");
        System.out.println("  [8] Salvar Configurações (cantinho-server.properties)");
        if (!GraphicsEnvironment.isHeadless()) {
            System.out.println("  [9] Abrir Interface Gráfica");
        }
        System.out.println("  [0] Sair e Encerrar");
        System.out.println("============================================================");
    }

    private void alternarServidor() {
        if (serverManager.isRunning()) {
            serverManager.stop();
        } else {
            try {
                config.save();
            } catch (IOException ignored) {
            }
            try {
                serverManager.start(config);
            } catch (Exception e) {
                System.out.println("ERRO ao iniciar servidor: " + e.getMessage());
            }
        }
        pausar();
    }

    private void abrirNavegador(String url, String nome) {
        if (!serverManager.isRunning()) {
            System.out.println("O servidor está parado. Inicie o servidor (opção 1) antes de abrir o " + nome + ".");
            pausar();
            return;
        }
        try {
            ServerManager.abrirNoNavegador(url);
            System.out.println(nome + " aberto em: " + url);
        } catch (Exception e) {
            System.out.println("Acesse manualmente no navegador: " + url);
        }
        pausar();
    }

    private void configurarPorta() {
        if (exigirServidorParado()) {
            return;
        }
        String entrada = lerLinha("Nova porta HTTP [" + config.getPort() + "]: ");
        if (entrada != null && !entrada.trim().isEmpty()) {
            try {
                int novaPorta = Integer.parseInt(entrada.trim());
                if (novaPorta >= 1 && novaPorta <= 65535) {
                    config.setPort(novaPorta);
                    System.out.println("Porta atualizada para " + novaPorta + ".");
                } else {
                    System.out.println("Porta deve estar entre 1 e 65535.");
                }
            } catch (NumberFormatException e) {
                System.out.println("Valor numérico inválido.");
            }
        }
    }

    private void configurarContextPath() {
        if (exigirServidorParado()) {
            return;
        }
        String atual = config.getContextPath().isEmpty() ? "/" : config.getContextPath();
        String entrada = lerLinha("Novo Context Path (use / para raiz) [" + atual + "]: ");
        if (entrada != null && !entrada.trim().isEmpty()) {
            config.setContextPath(entrada.trim());
            String novo = config.getContextPath().isEmpty() ? "/ (raiz)" : config.getContextPath();
            System.out.println("Context Path atualizado para " + novo + ".");
        }
    }

    private void configurarBancoDados() {
        if (exigirServidorParado()) {
            return;
        }
        System.out.println("\n--- Configuração do MySQL (pressione Enter para manter o valor atual) ---");
        String host = lerLinha("Host MySQL [" + config.getDbHost() + "]: ");
        if (host != null && !host.trim().isEmpty()) {
            config.setDbHost(host.trim());
        }

        String porta = lerLinha("Porta MySQL [" + config.getDbPort() + "]: ");
        if (porta != null && !porta.trim().isEmpty()) {
            try {
                int p = Integer.parseInt(porta.trim());
                if (p >= 1 && p <= 65535) {
                    config.setDbPort(p);
                }
            } catch (NumberFormatException e) {
                System.out.println("Porta inválida; mantido " + config.getDbPort() + ".");
            }
        }

        String banco = lerLinha("Nome do Banco [" + config.getDbName() + "]: ");
        if (banco != null && !banco.trim().isEmpty()) {
            config.setDbName(banco.trim());
        }

        String user = lerLinha("Usuário MySQL [" + config.getDbUser() + "]: ");
        if (user != null && !user.trim().isEmpty()) {
            config.setDbUser(user.trim());
        }

        String alterarSenha = lerLinha("Alterar senha do MySQL? (s/N): ");
        if (alterarSenha != null && alterarSenha.trim().equalsIgnoreCase("s")) {
            Console console = System.console();
            if (console != null) {
                char[] pwd = console.readPassword("Nova senha (Enter para senha vazia): ");
                config.setDbPass(pwd != null ? new String(pwd) : "");
            } else {
                String pwd = lerLinha("Nova senha (Enter para senha vazia): ");
                config.setDbPass(pwd != null ? pwd : "");
            }
        }
        System.out.println("Configurações do MySQL atualizadas!");
    }

    private void salvarConfiguracoes() {
        try {
            config.save();
            System.out.println("Configurações salvas em cantinho-server.properties.");
        } catch (IOException e) {
            System.out.println("Erro ao salvar configurações: " + e.getMessage());
        }
    }

    private boolean exigirServidorParado() {
        if (serverManager.isRunning()) {
            System.out.println("Pare o servidor (opção 1) antes de alterar esta configuração.");
            pausar();
            return true;
        }
        return false;
    }

    private void encerrar() {
        if (serverManager.isRunning()) {
            serverManager.stop();
        }
        System.out.println("Até logo! Cantinho do Banho encerrado.");
    }

    private String lerLinha(String prompt) {
        System.out.print(prompt);
        System.out.flush();
        try {
            return reader.readLine();
        } catch (IOException e) {
            return null;
        }
    }

    private void pausar() {
        lerLinha("\nPressione Enter para continuar...");
    }
}
