package com.app.cantinho_banho.controller;

import com.app.cantinho_banho.dao.ClienteDAO;
import com.app.cantinho_banho.dao.PacoteDAO;
import com.app.cantinho_banho.dao.PetDAO;
import com.app.cantinho_banho.dao.UsuarioDAO;
import com.app.cantinho_banho.dao.VendaPacoteDAO;
import com.app.cantinho_banho.model.Cliente;
import com.app.cantinho_banho.model.Pacote;
import com.app.cantinho_banho.model.Pet;
import com.app.cantinho_banho.model.Usuario;
import com.app.cantinho_banho.model.VendaPacote;
import com.app.cantinho_banho.model.Endereco; // 🟢 Importante importar o novo modelo
import com.app.cantinho_banho.resources.Function;
import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import org.mindrot.jbcrypt.BCrypt;
import java.io.IOException;
import java.lang.reflect.Type;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/api/clientes/cadastrar")
public class CadastrarClienteServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try {
            String nome = request.getParameter("nome");
            if (nome == null || nome.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Nome do cliente é obrigatório.");
                return;
            }
            if (Function.isInicioBarraInvertida(nome)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Nome não pode iniciar com barra invertida.");
                return;
            }
            nome = nome.trim();

            String telefone = request.getParameter("telefone");
            if (telefone == null || telefone.trim().isEmpty()) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Telefone/WhatsApp do cliente é obrigatório.");
                return;
            }
            telefone = telefone.trim();
            String email = request.getParameter("email");
            if (Function.isInicioBarraInvertida(email)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O E-mail não pode iniciar com barra invertida.");
                return;
            }

            String cpf = request.getParameter("cpf");
            String cep = request.getParameter("cep");
            if (Function.isInicioBarraInvertida(cep)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O CEP não pode iniciar com barra invertida.");
                return;
            }

            String logradouro = request.getParameter("logradouro");
            if (Function.isInicioBarraInvertida(logradouro)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Logradouro não pode iniciar com barra invertida.");
                return;
            }

            String numero = request.getParameter("numero");
            if (Function.isInicioBarraInvertida(numero)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Número não pode iniciar com barra invertida.");
                return;
            }

            String bairro = request.getParameter("bairro");
            if (Function.isInicioBarraInvertida(bairro)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("O Bairro não pode iniciar com barra invertida.");
                return;
            }

            String cidade = request.getParameter("cidade");
            if (Function.isInicioBarraInvertida(cidade)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("A Cidade não pode iniciar com barra invertida.");
                return;
            }

            String uf = request.getParameter("uf");
            if (Function.isInicioBarraInvertida(uf)) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                response.setContentType("text/plain;charset=UTF-8");
                response.getWriter().write("A UF não pode iniciar com barra invertida.");
                return;
            }

            ClienteDAO clienteDAO = new ClienteDAO();

            // Só reaproveita um cliente existente se NOME e TELEFONE forem os mesmos.
            // Antes bastava o telefone: um cliente novo com o telefone de outro era unificado com ele.
            Long id = clienteDAO.buscarIdPorTelefoneENome(telefone, nome);
            Cliente cliente = null;

            if (id != null && id > 0) {
                cliente = clienteDAO.buscarPorId(id);
            }

            if (cliente == null) {
                cliente = new Cliente();
                cliente.setNome(nome);
                cliente.setTelefone(telefone);
            }

            // Guarda e-mail e CPF também no cadastro do cliente (contato), independente de haver login
            if (email != null && !email.trim().isEmpty()) {
                cliente.setEmail(email.trim());
            }
            if (cpf != null && !cpf.trim().isEmpty()) {
                cliente.setCpf(cpf.trim());
            }

            // Este cadastro sempre passa pela tela "+ Novo Cliente" da equipe,
            // então marca (ou confirma) que o cliente é de cadastro manual.
            cliente.setCadastradoManualmente(true);

            if (cep != null && !cep.trim().isEmpty()) {
                Endereco endereco = new Endereco();
                endereco.setCep(cep);
                endereco.setLogradouro(logradouro);
                endereco.setNumero(numero);
                endereco.setBairro(bairro);
                endereco.setCidade(cidade);
                endereco.setUf(uf);

                cliente.setEndereco(endereco);
            }

            String senhaGerada = null;

            if (email != null && !email.trim().isEmpty() && cpf != null && !cpf.trim().isEmpty()) {
                UsuarioDAO usuarioDAO = new UsuarioDAO();

                if (usuarioDAO.existeEmail(email)) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.getWriter().write("Este e-mail já está em uso.");
                    return;
                }

                if (usuarioDAO.existeCpf(cpf)) {
                    response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                    response.getWriter().write("Este CPF já está em uso.");
                    return;
                }

                senhaGerada = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
                String senhaCriptografada = BCrypt.hashpw(senhaGerada, BCrypt.gensalt());

                Usuario usuario = new Usuario();
                usuario.setNome(nome);
                usuario.setEmail(email);
                usuario.setCpf(cpf);
                usuario.setSenha(senhaCriptografada);
                usuario.setPerfil("Cliente");
                usuario.setAtivo(true);
                usuario.setReset_password(true);

                cliente.setUsuario(usuario);
            }

            cliente = clienteDAO.salvar(cliente);

            // 🟢 Salva os pets enviados junto com o cadastro do cliente
            String petsJson = request.getParameter("pets");
            Pet primeiroPetSalvo = null;
            if (petsJson != null && !petsJson.trim().isEmpty()) {
                PetDAO petDAO = new PetDAO();
                Gson gson = new Gson();
                Type tipoLista = new TypeToken<List<Map<String, String>>>() {
                }.getType();
                List<Map<String, String>> petsData = gson.fromJson(petsJson, tipoLista);

                for (Map<String, String> petData : petsData) {
                    String nomePet = petData.get("nome");
                    if (nomePet == null || nomePet.trim().isEmpty()) {
                        continue;
                    }
                    if (Function.isInicioBarraInvertida(nomePet)) {
                        continue;
                    }

                    Pet pet = new Pet();
                    pet.setNome(nomePet);
                    pet.setRaca(petData.getOrDefault("raca", ""));
                    pet.setPorte(petData.getOrDefault("tamanho", ""));
                    pet.setObs(petData.getOrDefault("observacoes", ""));
                    pet.setTipo("");
                    pet.setDono(cliente);

                    Pet petSalvo = petDAO.salvarOuAtualizar(pet);
                    if (petSalvo == null) {
                        throw new IllegalStateException("Não foi possível salvar o pet " + nomePet + ".");
                    }
                    if (primeiroPetSalvo == null) {
                        primeiroPetSalvo = petSalvo;
                    }
                }
            }

            // 🟢 Vincula o pacote escolhido (se houver) ao pet do novo cliente.
            // Pacotes pertencem a um pet específico — no cadastro inicial, vincula ao
            // primeiro pet informado (se o cliente tiver mais de um, dá pra ajustar
            // depois em "Vender Pacote", escolhendo o pet certo para cada um).
            String pacoteIdStr = request.getParameter("pacoteId");
            if (pacoteIdStr != null && !pacoteIdStr.trim().isEmpty() && primeiroPetSalvo != null) {
                Long pacoteId = Long.parseLong(pacoteIdStr);
                Pacote pacote = new PacoteDAO().buscarPorId(pacoteId);

                if (pacote != null) {
                    VendaPacoteDAO vendaDAO = new VendaPacoteDAO();

                    String dataAssinaturaStr = request.getParameter("dataAssinaturaPacote");
                    LocalDateTime dataVenda = (dataAssinaturaStr != null && !dataAssinaturaStr.trim().isEmpty())
                            ? LocalDate.parse(dataAssinaturaStr).atStartOfDay()
                            : LocalDateTime.now();

                    VendaPacote venda = VendaPacote.novaVenda(cliente, primeiroPetSalvo, pacote, dataVenda,
                            pacote.getValor(), "Não Informado");

                    vendaDAO.salvar(venda);
                }
            }

            String json = String.format("{\"senha\": \"%s\", \"telefone\": \"%s\", \"status\": \"sucesso\"}",
                    Function.escapeJson(senhaGerada),
                    Function.escapeJson(cliente.getTelefone()));

            response.setStatus(HttpServletResponse.SC_OK);
            response.getWriter().write(json);

            com.app.cantinho_banho.websocket.AtualizacaoWebSocket.notificarTodosCadCliente();

        } catch (Exception e) {
            e.printStackTrace();
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            response.getWriter().write("Erro no servidor: " + e.getMessage());
        }
    }
}
