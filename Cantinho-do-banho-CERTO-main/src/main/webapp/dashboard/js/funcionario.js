let editFuncId = null;

function carregarFuncionariosDoBanco(isAdm = false) {
    const elLista = document.getElementById('lista-funcs-cad');

    // 1. ATIVAR O AGUARDE (Antes do fetch)
    const loadingHTML = `
        <div class="loading-state" style="grid-column: 1/-1; text-align: center; padding: 40px;">
            <i class="fas fa-circle-notch fa-spin" style="font-size: 2rem; color: #C9A96E; margin-bottom: 10px;"></i>
            <p style="color: #888; font-family: 'Cormorant Garamond', serif;">Consultando banco de dados...</p>
        </div>
    `;

    if (elLista)
        elLista.innerHTML = loadingHTML;

    let urlDaApi = '../api/funcionarios/listar';

    if (isAdm) {
        urlDaApi = '../api/funcionarios/listar-adm';
    }
    return fetch(urlDaApi)
            .then(response => {
                if (!response.ok)
                    throw new Error("Erro ao buscar dados do servidor.");
                return response.json();
            })
            .then(dadosRecebidos => {
                funcionarios = dadosRecebidos;

                renderFuncionarios();

                populateFuncSelects();

            })
            .catch(error => {
                console.error("Erro:", error);
                if (elLista) {
                    elLista.innerHTML = `
                    <div class="empty-state" style="grid-column: 1/-1; color:#dc3545">
                        <i class="fas fa-exclamation-triangle"></i>
                        <p>Erro de conexão com o banco de dados. Verifique o servidor.</p>
                    </div>`;
                }
            });
}

function renderFuncionarios() {
    renderFuncsCadastro();
}

function renderFuncsCadastro() {
    const el = document.getElementById('lista-funcs-cad');
    if (!el)
        return;

    if (!funcionarios.length) {
        el.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fas fa-users" style="color:#555"></i><p>Nenhum funcionário cadastrado</p></div>`;
        return;
    }

    el.innerHTML = funcionarios.map(f => {
        // Verifica se a conta do funcionário está ativa. 
        // Lida com várias formas que o Java pode ter enviado o JSON (f.conta_ativa ou f.usuario.ativo)
        const isAtivo = (f.conta_ativa === true || f.conta_ativa === "true") ||
                (f.usuario && f.usuario.ativo === true) ||
                (f.ativo === true);

        if (!isAtivo) {
            return `
            <div class="func-cad-card" style="background: #111; border-color: #222; opacity: 0.65; transition: 0.3s;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.65'">
              <div class="func-avatar" style="background: #1a1a1a; border-color: #333; color: #555;">
                <i class="fas fa-user-slash" style="font-size: 1.1rem;"></i>
              </div>
              <div class="func-cad-info">
                <div class="func-cad-nome" style="color: #666; text-decoration: line-through;">${f.nome}</div>
                <div class="func-cad-cargo" style="color: #dc3545; font-weight: 700; font-size: 0.7rem; margin-top: 4px; letter-spacing: 1px;">
                  <i class="fas fa-ban" style="margin-right: 3px;"></i> DESATIVADO
                </div>
              </div>
              <div style="display:flex;gap:6px">
                <button class="btn-sm-primary" style="background: #1a1a1a; border-color: #333; color: #888;" onclick="abrirModalFunc(${f.id})" title="Ver / Reativar"><i class="fas fa-edit"></i></button>
              </div>
            </div>`;
        }

        return `
            <div class="func-cad-card">
                  <div class="func-avatar">${f.nome.charAt(0).toUpperCase()}</div>
                  <div class="func-cad-info">
                    <div class="func-cad-nome">${f.nome}</div>
                    <div style="font-size: 0.8rem; color: #C9A96E; margin-top: 2px; font-weight: 600;">
                        <i class="fas fa-id-badge" style="font-size: 0.7rem; margin-right: 3px;"></i> ${f.matricula || 'Sem Matrícula'}
                    </div>
                    <div class="func-cad-cargo">${f.perfil || '—'}</div>
                    <div class="func-cad-endereco" style="font-size: 0.75rem; color: #888; margin-top: 2px;">
                      <i class="fas fa-map-marker-alt" style="font-size: 0.65rem;"></i> 
                      ${f.endereco ? `${f.endereco.bairro}, ${f.endereco.cidade}` : 'Endereço não informado'}
                    </div>
                  </div>
                  <div style="display:flex;gap:6px">
                    <button class="btn-sm-primary" onclick="abrirModalFunc(${f.id})" title="Editar"><i class="fas fa-edit"></i></button>
                    <button class="btn-danger-sm" onclick="excluirFunc(${f.id})" title="Desativar Acesso"><i class="fas fa-trash"></i></button>
                  </div>
                </div>`;
    }).join('');
}

function abrirModalFunc(id = null) {
    editFuncId = id;

    document.getElementById('modal-func-titulo').textContent = id ? 'Editar Usuário' : 'Novo Usuário';
    const campoSenha = document.getElementById('senhaFuncionario');

    const divDadosEdicao = document.getElementById('divDadosEdicao');

    if (id) {
        const f = funcionarios.find(x => x.id === id);
        if (!f)
            return;

        document.getElementById('nomeFuncionario').value = f.nome || '';
        document.getElementById('emailFuncionario').value = f.email || '';
        document.getElementById('cpfFuncionario').value = f.cpf || '';
        document.getElementById('rgFuncionario').value = f.rg || '';
        document.getElementById('perfilFuncionario').value = f.perfil || 'Selecione';
        document.getElementById('func-cargo').value = f.funcao || '';
        if (f.salario) {
            let valorString = f.salario.toFixed(2).replace('.', '');
            document.getElementById('salarioFunc').value = valorString;
            mascaraMoeda({target: document.getElementById('salarioFunc')});
        } else {
            document.getElementById('salarioFunc').value = '';
        }

        if (f.endereco) {
            document.getElementById('cep-func').value = f.endereco.cep || '';
            document.getElementById('logradouro-func').value = f.endereco.logradouro || '';
            document.getElementById('numero-func').value = f.endereco.numero || '';
            document.getElementById('bairro-func').value = f.endereco.bairro || '';
            document.getElementById('cidade-func').value = f.endereco.cidade || '';
            document.getElementById('uf-func').value = f.endereco.uf || '';
            document.getElementById('complemento-func').value = f.endereco.complemento || '';
        }

        const isAtivo = (f.conta_ativa === true || f.conta_ativa === "true");
        document.getElementById('statusConta').value = isAtivo ? "true" : "false";

        if (f.data_criacao && f.data_criacao !== "") {
            document.getElementById('dataCriacaoFunc').value = f.data_criacao;
        } else {
            document.getElementById('dataCriacaoFunc').value = 'Data não registrada';
        }

        if (divDadosEdicao)
            divDadosEdicao.style.display = 'block';

        campoSenha.value = '';
        campoSenha.disabled = true;
        campoSenha.placeholder = 'Senha (não alterável aqui)';

        mostrarOcultarFuncao();
        validarFormulario();

    } else {
        const camposLimpar = ['nomeFuncionario', 'emailFuncionario', 'senhaFuncionario', 'cpfFuncionario', 'rgFuncionario', 'perfilFuncionario', 'func-cargo', 'salarioFunc'];
        camposLimpar.forEach(campoId => {
            const elemento = document.getElementById(campoId);
            if (elemento)
                elemento.value = '';
        });

        document.getElementById('statusConta').value = "true";
        document.getElementById('dataCriacaoFunc').value = '';

        if (divDadosEdicao)
            divDadosEdicao.style.display = 'none';

        campoSenha.disabled = false;
        campoSenha.placeholder = 'Crie uma senha forte';

        mostrarOcultarFuncao();
        validarFormulario();
    }
    document.getElementById('modalFunc').classList.remove('hidden');
    const modal = document.getElementById('modalFunc');

if (!modal) {
    alert('Modal de funcionário não encontrado.');
    return;
}

document.body.appendChild(modal);
modal.classList.remove('hidden');
}

function fecharModalFunc() {
    const camposLimpar = [
        'nomeFuncionario', 'emailFuncionario', 'senhaFuncionario',
        'cpfFuncionario', 'rgFuncionario', 'perfilFuncionario',
        'func-cargo', 'salarioFunc', 'cep-func', 'logradouro-func',
        'numero-func', 'bairro-func', 'cidade-func', 'uf-func',
        'complemento-func'
    ];

    camposLimpar.forEach(campoId => {
        const el = document.getElementById(campoId);
        if (el) {
            el.value = '';
            el.style.borderColor = '';
        }
    });

    document.getElementById('modalFunc').classList.add('hidden');
    editFuncId = null;
    const modal = document.getElementById('modalFunc');

if (modal) {
    modal.classList.add('hidden');
}
}

function fecharModalInfoFunc() {
    document.getElementById('modalInfoNovoFunc').classList.add('hidden');

    document.getElementById('info-matricula').textContent = '';
    document.getElementById('info-nome').textContent = '';
    document.getElementById('info-email').textContent = '';
    document.getElementById('info-senha').textContent = '';
    document.getElementById('info-funcao').textContent = '';
    document.getElementById('info-perfil').textContent = '';
}

function mostrarOcultarFuncao() {
    const perfilSelecionado = document.getElementById('perfilFuncionario').value;
    const divFuncao = document.getElementById('divFuncao');
    const inputFuncao = document.getElementById('func-cargo');
    const inputSalario = document.getElementById('salarioFunc');

    if (perfilSelecionado === 'Funcionario') {
        divFuncao.style.display = 'block';
        inputFuncao.required = true;
    } else {
        divFuncao.style.display = 'none';
        inputFuncao.required = false;
        inputSalario.required = false;
    }
    if (typeof validarFormulario === 'function') {
        validarFormulario();
    }
}

function cadastrarUsuario(event) {
    event.preventDefault();

    // 1. Captura o botão que foi clicado
    const btnSalvar = document.querySelector('#modalFunc .btn-primary');
    const textoOriginalBotao = btnSalvar.innerHTML;

    // 2. Coloca o botão em estado de "Aguarde"
    btnSalvar.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Aguarde...';
    btnSalvar.disabled = true;
    btnSalvar.style.cursor = 'wait';
    btnSalvar.style.opacity = '0.7';

    const nomeDigitado = document.getElementById('nomeFuncionario').value;
    const emailDigitado = document.getElementById('emailFuncionario').value;
    const senhaDigitada = document.getElementById('senhaFuncionario').value;
    const funcaoDigitada = document.getElementById('func-cargo').value;
    const perfilSelecionado = document.getElementById('perfilFuncionario').value;
    const salarioDigitado = document.getElementById('salarioFunc').value;

    const formData = new FormData();
    formData.append('nome', nomeDigitado);
    formData.append('email', emailDigitado);
    formData.append('cpf', document.getElementById('cpfFuncionario').value);
    formData.append('rg', document.getElementById('rgFuncionario').value);
    formData.append('perfil', perfilSelecionado);
    formData.append('funcao', funcaoDigitada);

    const statusConta = document.getElementById('statusConta');
    if (statusConta) {
        formData.append('ativo', statusConta.value);
    }

    let salarioFormatado = document.getElementById('salarioFunc').value;
    if (salarioFormatado) {
        salarioFormatado = salarioFormatado.replace('R$ ', '').replace(/\./g, '').replace(',', '.');
    }
    formData.append('salario', salarioFormatado);

    const prefixo = 'func';
    const camposEndereco = ['cep', 'logradouro', 'numero', 'bairro', 'cidade', 'uf', 'complemento'];

    camposEndereco.forEach(campo => {
        const el = document.getElementById(`${campo}-${prefixo}`);

        if (el && el.value) {
            formData.append(campo, el.value);
        }
    });

    const eraCadastro = !editFuncId;
    let urlDaApi = '../api/funcionarios/cadastrar';

    if (editFuncId) {
        // Edição, envia o ID e muda a rota! (NÃO envia a senha)
        formData.append('id', editFuncId);
        urlDaApi = '../api/funcionarios/atualizar';
    } else {
        // Cadastro, envia a senha e mantém a rota de cadastrar
        formData.append('senha', senhaDigitada);
    }

    const urlEncodedData = new URLSearchParams(formData).toString();

    fetch(urlDaApi, {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'},
        body: urlEncodedData
    })
            .then(response => {
                if (response.ok) {
                    return response.json();
                } else {
                    return response.text().then(text => {
                        throw new Error(text);
                    });
                }
            })
            .then(dadosRecebidos => {
                restaurarBotaoSalvar(btnSalvar, textoOriginalBotao);
                fecharModalFunc();

                // Só exibe a tela de "Sucesso com Senha e Matrícula" se for um cadastro NOVO
                if (eraCadastro && dadosRecebidos && dadosRecebidos.matricula) {
                    document.getElementById('info-matricula').textContent = dadosRecebidos.matricula;
                    document.getElementById('info-nome').textContent = formData.get('nome');
                    document.getElementById('info-email').textContent = formData.get('email');
                    document.getElementById('info-senha').textContent = formData.get('senha');
                    document.getElementById('info-funcao').textContent = formData.get('funcao');
                    const infoSalario = document.getElementById('info-salario');
                    if (infoSalario)
                        infoSalario.textContent = formData.get('salario');
                    document.getElementById('info-perfil').textContent = formData.get('perfil');

                    document.getElementById('modalInfoNovoFunc').classList.remove('hidden');
                }

                carregarFuncionariosDoBanco(isAdm);
            })
            .catch(error => {
                restaurarBotaoSalvar(btnSalvar, textoOriginalBotao);
                console.error("Error: ", error.message);
                exibirMensagem('Erro ao cadastrar funcionário.', 'error');
            });
}

async function excluirFunc(id) {
    const func = (funcionarios || []).find(f => f.id === id);
    const ehAdmin = func && func.perfil === 'Admin';

    if (ehAdmin) {
        const totalAdmins = (funcionarios || []).filter(f => f.perfil === 'Admin').length;
        if (totalAdmins <= 1) {
            exibirMensagem('Não é possível excluir este Administrador: o sistema precisa ter pelo menos 1 Admin cadastrado.', 'error');
            return;
        }
        if (!(await exibirConfirmacao(`Atenção: "${func.nome}" é um Administrador. Tem certeza que deseja excluir este acesso de Admin permanentemente?`, {
            titulo: 'Excluir Administrador',
            icone: 'fa-user-shield',
            textoConfirmar: 'Excluir Admin',
            corConfirmar: '#dc3545'
        }))) {
            return;
        }
    } else {
        if (!(await exibirConfirmacao('Tem certeza que deseja excluir este funcionário permanentemente? O acesso dele ao sistema será revogado.', {
            titulo: 'Excluir Funcionário',
            icone: 'fa-user-slash',
            textoConfirmar: 'Excluir',
            corConfirmar: '#dc3545'
        }))) {
            return;
        }
    }

    try {
        // Prepara os dados para enviar ao Java (Formato formulário)
        const params = new URLSearchParams();
        params.append('id', id);

        // Dispara a requisição POST para a Servlet
        const resposta = await fetch('../api/funcionarios/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Funcionário excluído com sucesso!', 'success');

            // Recarrega a lista de funcionários do banco para atualizar a tela e os dropdowns
            await carregarFuncionariosDoBanco(isAdm);

        } else {
            const msgErro = await resposta.text();
            console.error("Erro ao excluir: " + msgErro);
            exibirMensagem('Erro ao excluir funcionário', 'error');
        }
    } catch (erro) {
        console.error("Erro na requisição:", erro);
        exibirMensagem('Erro de conexão ao excluir funcionário.', 'error');
    }
}

function validarCPF(cpf) {
    cpf = cpf.replace(/[^\d]+/g, '');
    if (cpf === '' || cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf))
        return false;
    let add = 0;
    for (let i = 0; i < 9; i++)
        add += parseInt(cpf.charAt(i)) * (10 - i);
    let rev = 11 - (add % 11);
    if (rev === 10 || rev === 11)
        rev = 0;
    if (rev !== parseInt(cpf.charAt(9)))
        return false;
    add = 0;
    for (let i = 0; i < 10; i++)
        add += parseInt(cpf.charAt(i)) * (11 - i);
    rev = 11 - (add % 11);
    if (rev === 10 || rev === 11)
        rev = 0;
    if (rev !== parseInt(cpf.charAt(10)))
        return false;
    return true;
}

function validarFormulario() {
    const btnSalvar = document.querySelector('#modalFunc .btn-primary');
    const perfil = document.getElementById('perfilFuncionario').value;

    const campos = {
        nome: document.getElementById('nomeFuncionario'),
        email: document.getElementById('emailFuncionario'),
        cpf: document.getElementById('cpfFuncionario'),
        senha: document.getElementById('senhaFuncionario'),
        cargo: document.getElementById('func-cargo'),
        salario: document.getElementById('salarioFunc')
    };

    const cpfValido = validarCPF(campos.cpf.value);
    const emailValido = campos.email.value.includes('@') && campos.email.value.length > 5;
    const nomeValido = campos.nome.value.trim().length > 3;
    const senhaValida = editFuncId ? true : campos.senha.value.length >= 4;
    const perfilValido = perfil === 'Admin' || perfil === 'Funcionario';

    let cargoValido = true;
    let salarioValido = true;

    if (perfil === 'Funcionario') {
        cargoValido = campos.cargo.value.trim().length > 2;

        let salarioLimpo = campos.salario.value.replace('R$ ', '').replace(/\./g, '').replace(',', '.').trim();

        salarioValido = salarioLimpo.length > 0 && Number(salarioLimpo) >= 0;
    }

    aplicarEstiloValidacao(campos.cpf, cpfValido);
    aplicarEstiloValidacao(campos.email, emailValido);
    aplicarEstiloValidacao(campos.nome, nomeValido);
    if (!editFuncId)
        aplicarEstiloValidacao(campos.senha, senhaValida);

    if (perfil === 'Funcionario') {
        aplicarEstiloValidacao(campos.cargo, cargoValido);
        aplicarEstiloValidacao(campos.salario, salarioValido);
    }

    // O botão só acende se TUDO for verdadeiro
    btnSalvar.disabled = !(cpfValido && emailValido && nomeValido && senhaValida && perfilValido && cargoValido && salarioValido);
    btnSalvar.style.opacity = btnSalvar.disabled ? "0.5" : "1";
    btnSalvar.style.cursor = btnSalvar.disabled ? "not-allowed" : "pointer";
}

function aplicarEstiloValidacao(elemento, v) {
    if (elemento.value.length > 0) {
        elemento.style.borderColor = v ? "#28a745" : "#dc3545"; // Verde ou Vermelho
    } else {
        elemento.style.borderColor = "#ddd"; // Cor padrão
    }
}

document.querySelector('[data-page="funcionarios"]').addEventListener('click', () => {
    carregarFuncionariosDoBanco(isAdm);
});

document.addEventListener('DOMContentLoaded', () => {
    const ids = ['nomeFuncionario', 'emailFuncionario', 'cpfFuncionario', 'senhaFuncionario', 'func-cargo', 'salarioFunc'];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el)
            el.addEventListener('input', validarFormulario);
    });

    // Mascaras
    const inputCpf = document.getElementById('cpfFuncionario');
    if (inputCpf)
        inputCpf.addEventListener('input', mascaraFuncCPF);

    const inputRg = document.getElementById('rgFuncionario');
    if (inputRg)
        inputRg.addEventListener('input', mascaraRG);

    const inputSalario = document.getElementById('salarioFunc');
    if (inputSalario)
        inputSalario.addEventListener('input', mascaraMoeda);

    const inputCepFunc = document.getElementById('cep-func');

    if (inputCepFunc) {
        inputCepFunc.addEventListener('input', (e) => {
            // Aplica a máscara visual 00000-000
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/^(\d{5})(\d)/, "$1-$2");
            e.target.value = v.substring(0, 9);

            // CHAMA A BUSCA: Certifique-se que o prefixo é 'func'
            if (v.length === 9) {
                buscarCEP(v, 'func');
            }
        });
    }
});

// 🎭 MÁSCARAS DE INPUT

function mascaraFuncCPF(evento) {
    let v = evento.target.value.replace(/\D/g, ""); // Remove tudo o que não é dígito
    v = v.replace(/(\d{3})(\d)/, "$1.$2"); // Coloca um ponto entre o 3º e o 4º dígitos
    v = v.replace(/(\d{3})(\d)/, "$1.$2"); // Coloca um ponto entre o 6º e o 7º dígitos
    v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2"); // Coloca um hífen antes dos 2 últimos dígitos
    evento.target.value = v.substring(0, 14); // Limita a 14 caracteres (000.000.000-00)
}

function mascaraRG(evento) {
    // RG varia de estado para estado, essa máscara aceita números e a letra X no final
    let v = evento.target.value.replace(/[^0-9xX]/g, "");
    v = v.replace(/(\d{2})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})([0-9xX]{1})$/, "$1-$2");
    evento.target.value = v.substring(0, 12).toUpperCase(); // Ex: 12.345.678-9 ou 12.345.678-X
}

function mascaraMoeda(evento) {
    let v = evento.target.value.replace(/\D/g, ""); // Remove o que não é dígito
    if (v === "") {
        evento.target.value = "";
        return;
    }
    v = (v / 100).toFixed(2) + ""; // Divide por 100 para criar os centavos
    v = v.replace(".", ","); // Troca ponto por vírgula
    v = v.replace(/(\d)(?=(\d{3})+(?!\d))/g, "$1."); // Coloca ponto a cada 3 dígitos
    evento.target.value = "R$ " + v;
}

function restaurarBotaoSalvar(botao, textoOriginal) {
    botao.innerHTML = textoOriginal;
    botao.disabled = false;
    botao.style.cursor = 'pointer';
    botao.style.opacity = '1';
}

function populateFuncSelects() {
    const isFuncionario = (perfil === 'Funcionario');
    ['filtro-func-agenda'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (isFuncionario) {
                el.innerHTML = `<option value="${logado}">${logado}</option>`;
                el.value = logado;
                el.disabled = true;
                el.style.opacity = '0.8';
                el.style.cursor = 'not-allowed';
            } else {
                el.innerHTML = `<option value="">Todos os funcionários</option>` +
                        funcionarios.map(f => `<option value="${f.nome}">${f.nome}</option>`).join('');
                el.disabled = false;
                el.style.opacity = '1';
                el.style.cursor = 'pointer';
            }
        }
    });
}

function toggleSenha() {
    const check = document.getElementById('checkAlterarSenha');
    const campoSenha = document.getElementById('senhaFuncionario');

    if (check.checked) {
        campoSenha.disabled = false;
        campoSenha.placeholder = 'Digite a nova senha';
        campoSenha.required = true;
        campoSenha.focus();
    } else {
        campoSenha.disabled = true;
        campoSenha.value = '';
        campoSenha.placeholder = 'Senha não será alterada';
        campoSenha.required = false;
        campoSenha.style.borderColor = ''; // Tira a borda vermelha de erro se houver
    }

    // Dispara a validação para atualizar o botão "Salvar"
    if (typeof validarFormulario === 'function')
        validarFormulario();
}