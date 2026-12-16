package com.app.cantinho_banho.websocket;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArraySet;
import javax.websocket.OnClose;
import javax.websocket.OnError;
import javax.websocket.OnOpen;
import javax.websocket.Session;
import javax.websocket.server.ServerEndpoint;

@ServerEndpoint("/ws/notificacoes")
public class AtualizacaoWebSocket {

    private static final Set<Session> sessoes = new CopyOnWriteArraySet<>();

    @OnOpen
    public void onOpen(Session session) {
        sessoes.add(session);
    }

    @OnClose
    public void onClose(Session session) {
        sessoes.remove(session);
    }

    @OnError
    public void onError(Session session, Throwable throwable) {
        if (session != null) {
            sessoes.remove(session);
        }
    }

    private static void broadcast(String mensagem) {
        for (Session s : sessoes) {
            if (s == null || !s.isOpen()) {
                sessoes.remove(s);
                continue;
            }
            try {
                synchronized (s) {
                    if (s.isOpen()) {
                        s.getBasicRemote().sendText(mensagem);
                    }
                }
            } catch (IOException | IllegalStateException e) {
                sessoes.remove(s);
            } catch (Throwable t) {
                sessoes.remove(s);
            }
        }
    }

    public static void notificarTodos() {
        broadcast("ATUALIZAR_TELA");
    }

    public static void notificarTodosHorario() {
        broadcast("ATUALIZAR_HORARIO");
    }

    public static void notificarTodosCadCliente() {
        broadcast("ATUALIZAR_CADASTRO");
    }

    public static void notificarTodosCadPet() {
        broadcast("ATUALIZAR_PET");
    }

    public static void notificarTodosProduto() {
        broadcast("ATUALIZAR_PRODUTO");
    }

    public static void notificarTodosFornecedor() {
        broadcast("ATUALIZAR_FORNECEDORES");
    }

    public static void notificarTodosServico() {
        broadcast("ATUALIZAR_SERVICO");
    }

    public static void notificarTodosPacote() {
        broadcast("ATUALIZAR_PACOTE");
    }

    public static void notificarTodosDespesa() {
        broadcast("ATUALIZAR_DESPESA");
    }

    public static void notificarTodosConfigEmpresa() {
        broadcast("ATUALIZAR_CONFIG_EMPRESA");
    }

    public static void notificarTodosVenda() {
        broadcast("ATUALIZAR_VENDA");
    }

    public static void notificarTodosBoletos() {
        broadcast("ATUALIZAR_BOLETOS");
    }
}
