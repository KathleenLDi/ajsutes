package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.FuncionarioDAO;
import com.app.cantinho_banho.dao.UsuarioDAO;
import com.app.cantinho_banho.model.Endereco;
import com.app.cantinho_banho.model.Funcionario;
import com.app.cantinho_banho.model.Usuario;
import com.app.cantinho_banho.resources.Function;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/funcionarios/atualizar")
public class AtualizarFuncionarioServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        response.setCharacterEncoding("UTF-8");

        try {

            String idStr = request.getParameter("id");
            if (idStr == null || idStr.isEmpty()) {
                response.setStatus(400);
                response.getWriter().write("Erro: ID do usuário não fornecido");
                return;
            }

            String nome = request.getParameter("nome");
            if (Function.isInicioBarraInvertida(nome)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Nome não pode iniciar com barra invertida.");
                return;
            }

            String email = request.getParameter("email");
            if (Function.isInicioBarraInvertida(email)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O E-mail não pode iniciar com barra invertida.");
                return;
            }

            String cpf = request.getParameter("cpf");
            String rg = request.getParameter("rg");
            String perfil = request.getParameter("perfil");
            String funcao = request.getParameter("funcao");
            if (Function.isInicioBarraInvertida(funcao)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("A Função não pode iniciar com barra invertida.");
                return;
            }

            String salario = request.getParameter("salario");

            Endereco endFunc = new Endereco();
            endFunc.setCep(request.getParameter("cep"));
            endFunc.setLogradouro(request.getParameter("logradouro"));
            if (Function.isInicioBarraInvertida(endFunc.getLogradouro())) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Logradouro não pode iniciar com barra invertida.");
                return;
            }

            endFunc.setNumero(request.getParameter("numero"));
            if (Function.isInicioBarraInvertida(endFunc.getNumero())) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Número não pode iniciar com barra invertida.");
                return;
            }

            endFunc.setBairro(request.getParameter("bairro"));
            if (Function.isInicioBarraInvertida(endFunc.getBairro())) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Bairro não pode iniciar com barra invertida.");
                return;
            }

            endFunc.setCidade(request.getParameter("cidade"));
            endFunc.setUf(request.getParameter("uf"));
            endFunc.setComplemento(request.getParameter("complemento"));
            if (Function.isInicioBarraInvertida(endFunc.getComplemento())) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Complemento não pode iniciar com barra invertida.");
                return;
            }

            java.util.ArrayList<String> camposFaltando = new java.util.ArrayList<>();

            if (nome == null || nome.trim().isEmpty()) {
                camposFaltando.add("Nome");
            }
            if (email == null || email.trim().isEmpty()) {
                camposFaltando.add("E-mail");
            }
            if (cpf == null || cpf.trim().isEmpty()) {
                camposFaltando.add("CPF");
            }

            if ("Funcionario".equals(perfil)) {
                if (funcao == null || funcao.trim().isEmpty()) {
                    camposFaltando.add("Função");
                }
                if (salario == null || salario.trim().isEmpty()) {
                    camposFaltando.add("Salário");
                }
            }

            if (!camposFaltando.isEmpty()) {
                response.setStatus(400);
                response.getWriter().write("Erro. O Java não recebeu ou recebeu vazio: " + String.join(", ", camposFaltando));
                return;
            }

            Long id = Long.parseLong(idStr);
            FuncionarioDAO dao = new FuncionarioDAO();
            Funcionario f = dao.buscarPorId(id);
            if (f == null) {
                response.setStatus(404);
                response.getWriter().write("Erro: Funcionário não encontrado no banco.");
                return;
            }

            Usuario usuario = f.getUsuario();
            UsuarioDAO usuDAO = new UsuarioDAO();

            if (!usuario.getEmail().equals(email)) {
                if (usuDAO.existeEmail(email)) {
                    response.setStatus(409);
                    response.getWriter().write("Erro: Este e-mail já está sendo usado por outro usuário.");
                    return;
                }
                usuario.setEmail(email);
            }

            if (!usuario.getCpf().equals(cpf)) {
                if (usuDAO.existeCpf(cpf)) {
                    response.setStatus(409);
                    response.getWriter().write("Erro: Este CPF já está cadastrado.");
                    return;
                }
                usuario.setCpf(cpf);
            }
            usuario.setNome(nome);
            usuario.setRg(rg != null && !rg.trim().isEmpty() ? rg : null);

            String ativa = request.getParameter("ativo");
            if (ativa != null && !ativa.trim().isEmpty()) {
                if (ativa.equals("true")) {
                    usuario.setAtivo(true);
                } else {
                    usuario.setAtivo(false);
                }
            }

            if (perfil != null && !perfil.trim().isEmpty()) {
                usuario.setPerfil(perfil);
            }

            if (!"Cliente".equals(perfil)) {
                if (usuario.getPerfil().equals("Funcionario")) {
                    f.setFuncao(funcao);

                    String salarioStr = salario;
                    f.setSalario(salarioStr != null && !salarioStr.trim().isEmpty() ? Function.parseDecimal(salarioStr) : 0.0);
                } else if (usuario.getPerfil().equals("Admin")) {
                    f.setFuncao("Administrador");
                    f.setSalario(0.0);
                }

            }

            f.setEndereco(endFunc);

            dao.atualizar(f);

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodos();

            response.setStatus(200);
            response.setContentType("application/json");
            response.getWriter().write("{\"mensagem\": \"Funcionário atualizado com sucesso!\"}");

        } catch (NumberFormatException e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("Valor de salário ou ID inválido.");
        } catch (IOException e) {
            response.setStatus(500);
            response.getWriter().write("Erro ao atualizar funcionário. Detalhes: " + e.getMessage());
        }
    }
}
