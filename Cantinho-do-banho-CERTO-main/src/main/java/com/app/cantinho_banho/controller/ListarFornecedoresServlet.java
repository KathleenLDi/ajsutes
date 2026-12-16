package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.FornecedorDAO;
import com.app.cantinho_banho.model.Endereco;
import com.app.cantinho_banho.model.Fornecedor;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;

@WebServlet("/api/fornecedores/listar")
public class ListarFornecedoresServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");

        try {
            FornecedorDAO dao = new FornecedorDAO();
            List<Fornecedor> lista = dao.listarTodos();

            StringBuilder json = new StringBuilder();
            json.append("[");

            for (int i = 0; i < lista.size(); i++) {
                Fornecedor f = lista.get(i);

                json.append("{");
                json.append("\"id\":").append(f.getId()).append(",");

                String razaoSocial = com.app.cantinho_banho.resources.Function.escapeJson(f.getRazaoSocial());
                json.append("\"nome\":\"").append(razaoSocial).append("\",");

                String cnpj = com.app.cantinho_banho.resources.Function.escapeJson(f.getCnpj());
                json.append("\"cnpj\":\"").append(cnpj).append("\",");

                String telefone = com.app.cantinho_banho.resources.Function.escapeJson(f.getTelefone());
                json.append("\"telefone\":\"").append(telefone).append("\",");

                String email = com.app.cantinho_banho.resources.Function.escapeJson(f.getEmail());
                json.append("\"email\":\"").append(email).append("\",");

                if (f.getEndereco() != null) {
                    Endereco end = f.getEndereco();
                    json.append("\"endereco\":{");
                    json.append("\"cep\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getCep())).append("\",");
                    json.append("\"logradouro\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getLogradouro())).append("\",");
                    json.append("\"numero\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getNumero())).append("\",");
                    json.append("\"bairro\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getBairro())).append("\",");
                    json.append("\"cidade\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getCidade())).append("\",");
                    json.append("\"uf\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getUf())).append("\",");
                    json.append("\"complemento\":\"").append(com.app.cantinho_banho.resources.Function.escapeJson(end.getComplemento())).append("\"");
                    json.append("}");
                } else {
                    json.append("\"endereco\":null");
                }

                json.append("}");

                if (i < lista.size() - 1) {
                    json.append(",");
                }
            }
            json.append("]");

            response.getWriter().write(json.toString());

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("[]");
            e.printStackTrace();
        }
    }
}
