package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.dao.UsuarioDAO;
import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.Endereco;
import com.app.cantinho_banho.model.Usuario;
import com.app.cantinho_banho.resources.Function;
import java.io.IOException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/clientes/atualizar")
public class AtualizarClienteServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");
        try {
            Long id = Long.parseLong(request.getParameter("id"));
            ClienteDAO dao = new ClienteDAO();
            Cliente c = dao.buscarPorId(id);

            if (c != null) {
                c.setNome(request.getParameter("nome"));
                if (Function.isInicioBarraInvertida(c.getNome())) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.setContentType("text/plain;charset=UTF-8");
                    response.getWriter().write("O Nome do Cliente não pode iniciar com barra invertida.");
                    return;
                }

                c.setTelefone(request.getParameter("telefone"));

                // Lógica do Endereço
                Endereco end = c.getEndereco();
                if (end == null) {
                    end = new Endereco();
                }

                end.setCep(request.getParameter("cep"));
                end.setLogradouro(request.getParameter("logradouro"));
                if (Function.isInicioBarraInvertida(end.getLogradouro())) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.setContentType("text/plain;charset=UTF-8");
                    response.getWriter().write("O Logradouro não pode iniciar com barra invertida.");
                    return;
                }

                end.setNumero(request.getParameter("numero"));
                if (Function.isInicioBarraInvertida(end.getNumero())) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.setContentType("text/plain;charset=UTF-8");
                    response.getWriter().write("O Número não pode iniciar com barra invertida.");
                    return;
                }

                end.setBairro(request.getParameter("bairro"));
                if (Function.isInicioBarraInvertida(end.getBairro())) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.setContentType("text/plain;charset=UTF-8");
                    response.getWriter().write("O Bairro não pode iniciar com barra invertida.");
                    return;
                }

                end.setCidade(request.getParameter("cidade"));
                if (Function.isInicioBarraInvertida(end.getCidade())) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.setContentType("text/plain;charset=UTF-8");
                    response.getWriter().write("A Cidade não pode iniciar com barra invertida.");
                    return;
                }

                end.setUf(request.getParameter("uf"));
                if (Function.isInicioBarraInvertida(end.getUf())) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.setContentType("text/plain;charset=UTF-8");
                    response.getWriter().write("A UF não pode iniciar com barra invertida.");
                    return;
                }

                // Complemento é opcional e só é alterado se o campo veio na requisição
                String complemento = request.getParameter("complemento");
                if (complemento != null) {
                    if (Function.isInicioBarraInvertida(complemento)) {
                        erro(response, "O Complemento não pode iniciar com barra invertida.");
                        return;
                    }
                    end.setComplemento(complemento);
                }

                c.setEndereco(end);

                // E-mail e CPF: dados de contato do cliente (não exigem login).
                // Só são alterados quando enviados; campo enviado vazio limpa o dado.
                String emailParam = request.getParameter("email");
                String cpfParam = request.getParameter("cpf");
                UsuarioDAO usuarioDAO = new UsuarioDAO();
                Usuario usuario = c.getUsuario();

                if (emailParam != null) {
                    String email = trimOuNulo(emailParam);
                    if (email != null && !email.equalsIgnoreCase(c.getEmail())) {
                        boolean usadoPorUsuario = usuarioDAO.existeEmail(email)
                                && !(usuario != null && email.equalsIgnoreCase(usuario.getEmail()));
                        if (dao.existeEmailEmOutroCliente(email, c.getId()) || usadoPorUsuario) {
                            erro(response, "Este e-mail já está em uso.");
                            return;
                        }
                    }
                    c.setEmail(email);
                    // Cliente que já tem acesso: mantém o login em sincronia (login não pode ficar sem e-mail)
                    if (usuario != null && email != null) {
                        usuario.setEmail(email);
                    }
                }

                if (cpfParam != null) {
                    String cpf = trimOuNulo(cpfParam);
                    if (cpf != null && !cpf.equals(c.getCpf())) {
                        boolean usadoPorUsuario = usuarioDAO.existeCpf(cpf)
                                && !(usuario != null && cpf.equals(usuario.getCpf()));
                        if (dao.existeCpfEmOutroCliente(cpf, c.getId()) || usadoPorUsuario) {
                            erro(response, "Este CPF já está em uso.");
                            return;
                        }
                    }
                    c.setCpf(cpf);
                    if (usuario != null && cpf != null) {
                        usuario.setCpf(cpf);
                    }
                }

                if (usuario != null) {
                    usuario.setNome(c.getNome());
                }

                dao.salvar(c);
                response.setStatus(200);
                response.setContentType("application/json;charset=UTF-8");

                com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosCadCliente();
            }
        } catch (Exception e) {
            response.setStatus(500);
            response.getWriter().write("Erro: " + e.getMessage());
        }
    }

    private static String trimOuNulo(String v) {
        return (v == null || v.trim().isEmpty()) ? null : v.trim();
    }

    private static void erro(HttpServletResponse response, String msg) throws IOException {
        response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
        response.setContentType("text/plain;charset=UTF-8");
        response.getWriter().write(msg);
    }
}
