package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.dao.UsuarioDAO;
import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.Endereco;
import com.app.cantinho_banho.model.Usuario;
import java.util.UUID;
import org.mindrot.jbcrypt.BCrypt;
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

                // E-mail e CPF (dados de acesso). Só são tratados quando enviados e preenchidos.
                String email = trimOuNulo(request.getParameter("email"));
                String cpf = trimOuNulo(request.getParameter("cpf"));
                String senhaGerada = "";
                UsuarioDAO usuarioDAO = new UsuarioDAO();
                Usuario usuario = c.getUsuario();

                if (usuario != null) {
                    if (email != null && !email.equalsIgnoreCase(usuario.getEmail())) {
                        if (usuarioDAO.existeEmail(email)) {
                            erro(response, "Este e-mail já está em uso.");
                            return;
                        }
                        usuario.setEmail(email);
                    }
                    if (cpf != null && !cpf.equals(usuario.getCpf())) {
                        if (usuarioDAO.existeCpf(cpf)) {
                            erro(response, "Este CPF já está em uso.");
                            return;
                        }
                        usuario.setCpf(cpf);
                    }
                    usuario.setNome(c.getNome());
                } else if (email != null || cpf != null) {
                    if (email == null || cpf == null) {
                        erro(response, "Para criar o acesso do cliente, informe e-mail e CPF.");
                        return;
                    }
                    if (usuarioDAO.existeEmail(email)) {
                        erro(response, "Este e-mail já está em uso.");
                        return;
                    }
                    if (usuarioDAO.existeCpf(cpf)) {
                        erro(response, "Este CPF já está em uso.");
                        return;
                    }
                    senhaGerada = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
                    Usuario novo = new Usuario();
                    novo.setNome(c.getNome());
                    novo.setEmail(email);
                    novo.setCpf(cpf);
                    novo.setSenha(BCrypt.hashpw(senhaGerada, BCrypt.gensalt()));
                    novo.setPerfil("Cliente");
                    novo.setAtivo(true);
                    novo.setReset_password(true);
                    c.setUsuario(novo);
                }

                dao.salvar(c);
                response.setStatus(200);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"senhaGerada\":\"" + senhaGerada + "\"}");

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
