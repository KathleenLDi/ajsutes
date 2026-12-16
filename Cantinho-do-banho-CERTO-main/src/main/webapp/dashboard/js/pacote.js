// ==========================================
// GESTÃO DE PACOTES (ADMIN)
// ==========================================

// Monta as <option> de serviços a partir do cache carregado por carregarServicosNoSelect()
function montarOptionsServicos(servicoIdSelecionado) {
    const servicos = window.servicosParaPacote || [];
    if (servicos.length === 0) {
        return '<option value="">⚠️ Nenhum serviço cadastrado</option>';
    }
    return '<option value="">— Selecione o Serviço —</option>' +
            servicos.map(s => `<option value="${s.id}" ${String(s.id) === String(servicoIdSelecionado) ? 'selected' : ''}>${s.nome}</option>`).join('');
}

// Busca a lista de serviços (só isso, sem efeitos colaterais na tela) e guarda em cache.
// Compartilhada por carregarServicosNoSelect() e por garantirServicosPacoteCarregados(),
// para nunca disparar dois fetches concorrentes nem duplicar linhas na tela.
let _carregandoServicosPacotePromise = null;
function carregarListaServicosPacote() {
    if (!_carregandoServicosPacotePromise) {
        _carregandoServicosPacotePromise = fetch('../api/servicos/listar')
            .then(resposta => {
                if (!resposta.ok)
                    throw new Error('Falha na resposta do servidor');
                return resposta.json();
            })
            .then(lista => {
                window.servicosParaPacote = lista;
            })
            .catch(erro => {
                console.error("Erro ao carregar serviços para o pacote:", erro);
                window.servicosParaPacote = window.servicosParaPacote || [];
            })
            .finally(() => {
                _carregandoServicosPacotePromise = null;
            });
    }
    return _carregandoServicosPacotePromise;
}

// Garante que a lista de serviços já foi carregada antes de montar uma linha do pacote.
// Evita a corrida onde o usuário clica em "Adicionar Serviço" antes do fetch de
// /api/servicos/listar terminar, o que deixava o menu de serviço vazio.
async function garantirServicosPacoteCarregados() {
    if (window.servicosParaPacote && window.servicosParaPacote.length > 0) {
        return;
    }
    await carregarListaServicosPacote();
}

// Cria uma linha de "serviço + nº de sessões" dentro do formulário de Novo Pacote ou Editar Pacote
async function adicionarItemPacote(tipo, servicoId, sessoes) {
    const container = document.getElementById(`itens-${tipo}-pacote`);
    if (!container)
        return;

    await garantirServicosPacoteCarregados();

    const linha = document.createElement('div');
    linha.className = 'linha-item-pacote';
    linha.style = 'display:flex; gap:8px; align-items:center;';
    linha.innerHTML = `
        <select class="form-ctrl item-pacote-servico" style="flex: 2;">
            ${montarOptionsServicos(servicoId)}
        </select>
        <input type="number" class="form-ctrl item-pacote-sessoes" style="flex: 1;" min="1" placeholder="Sessões" value="${sessoes || ''}">
        <button type="button" onclick="this.parentElement.remove()" title="Remover serviço" style="background: transparent; border: none; color: #dc3545; cursor: pointer; font-size: 1rem; padding: 4px 8px;">
            <i class="fas fa-trash-alt"></i>
        </button>
    `;
    container.appendChild(linha);
}

// Lê todas as linhas preenchidas de um formulário e monta o array {servicoId, sessoes}
function coletarItensPacote(tipo) {
    const container = document.getElementById(`itens-${tipo}-pacote`);
    if (!container)
        return [];

    const itens = [];
    container.querySelectorAll('.linha-item-pacote').forEach(linha => {
        const servicoId = linha.querySelector('.item-pacote-servico').value;
        const sessoes = parseInt(linha.querySelector('.item-pacote-sessoes').value);

        if (servicoId && sessoes > 0) {
            itens.push({servicoId: parseInt(servicoId), sessoes: sessoes});
        }
    });
    return itens;
}

async function carregarPacotesAdmin() {
    const container = document.getElementById('lista-pacotes-admin');
    if (!container)
        return;

    container.innerHTML = '<span style="color: #888; font-size: 0.9rem;"><i class="fas fa-spinner fa-spin"></i> Carregando pacotes...</span>';

    try {
        const res = await fetch('../api/pacotes/listar');

        if (res.ok) {
            const pacotes = await res.json();

            if (pacotes.length === 0) {
                container.innerHTML = "<span style='color: #888; font-size: 0.9rem;'>Nenhum pacote cadastrado.</span>";
                return;
            }

            container.innerHTML = pacotes.map(p => {
                const itens = p.itens || [];
                const resumoServicos = itens.length > 0
                        ? itens.map(i => `${i.nomeServico} (${i.sessoes}x)`).join(' + ')
                        : 'Nenhum serviço vinculado';
                const sessoes = p.sessoes || 0;

                return `
                <div style="background: #1a1a1a; padding: 12px 15px; border-radius: 6px; border-left: 4px solid #C9A96E; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <div>
                        <strong style="color: #fff; font-size: 0.95rem;">${p.nome}</strong><br>
                        <span style="color: #aaa; font-size: 0.8rem;">
                            <i class="fas fa-shower" style="margin-right: 4px;"></i> ${sessoes} sessões no total |
                            <i class="far fa-calendar-alt" style="margin-right: 4px; margin-left: 6px;"></i> Válido por ${p.validade} dias
                        </span><br>
                        <span style="color: #C9A96E; font-size: 0.8rem;">
                            <i class="fas fa-cut" style="margin-right: 4px;"></i> ${resumoServicos}
                        </span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 15px; text-align: right;">
                        <strong style="color: #28a745; font-size: 1.05rem;">R$ ${p.valor.toFixed(2)}</strong>

                        <button onclick="editarPacote(${p.id})" title="Editar Pacote" style="background: transparent; border: none; color: #17a2b8; cursor: pointer; font-size: 1.1rem; transition: 0.2s; padding: 5px;" onmouseover="this.style.color='#117a8b'" onmouseout="this.style.color='#17a2b8'">
                                <i class="fas fa-edit"></i>
                            </button>
                        <button onclick="excluirPacote(${p.id}, '${p.nome}', ${sessoes})" title="Excluir Pacote" style="background: transparent; border: none; color: #dc3545; cursor: pointer; font-size: 1.1rem; transition: 0.2s; padding: 5px;" onmouseover="this.style.color='#a71d2a'" onmouseout="this.style.color='#dc3545'">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
                `;
            }).join('');

            window.pacotesCadastrados = pacotes;
        } else {
            container.innerHTML = "<span style='color: #dc3545; font-size: 0.9rem;'>Erro ao carregar pacotes da base de dados.</span>";
        }
    } catch (e) {
        console.error("Erro na requisição listar pacotes:", e);
        container.innerHTML = "<span style='color: #dc3545; font-size: 0.9rem;'>Falha na conexão com o servidor.</span>";
    }
}

async function salvarPacoteAdmin(e) {
    e.preventDefault();

    const nome = document.getElementById('pacote-nome').value;
    const validade = document.getElementById('pacote-validade').value;
    const valor = document.getElementById('pacote-valor').value;
    const itens = coletarItensPacote('novo');

    if (itens.length === 0) {
        exibirMensagem('Adicione pelo menos um serviço com a quantidade de sessões.', 'info');
        return;
    }

    const params = new URLSearchParams();
    params.append('nome', nome);
    params.append('validade', validade);
    params.append('valor', valor);
    params.append('itens', JSON.stringify(itens));

    const btnSubmit = document.querySelector('#form-novo-pacote button[type="submit"]');
    const textoOriginal = btnSubmit.innerHTML;
    btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
    btnSubmit.disabled = true;

    try {
        const res = await fetch('../api/pacotes/cadastrar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (res.ok) {
            document.getElementById('form-novo-pacote').reset();
            document.getElementById('itens-novo-pacote').innerHTML = '';
            adicionarItemPacote('novo');
            carregarPacotesAdmin();

            exibirMensagem('Pacote "' + nome + '" criado com sucesso!', 'success');
        } else {
            const msg = await res.text();
            exibirMensagem('Erro ao criar pacote' + (msg ? ': ' + msg : '.'), 'error');
        }
    } catch (erro) {
        console.error("Erro na requisição cadastrar pacote:", erro);
    } finally {
        btnSubmit.innerHTML = textoOriginal;
        btnSubmit.disabled = false;
    }
}

function editarPacote(id) {
    const pacotes = window.pacotesCadastrados || [];
    const pacote = pacotes.find(p => p.id === id);

    if (!pacote) {
        exibirMensagem('Erro: Pacote não encontrado.', 'error');
        return;
    }

    document.getElementById('edit-pacote-id').value = pacote.id;
    document.getElementById('edit-pacote-nome').value = pacote.nome;
    document.getElementById('edit-pacote-validade').value = pacote.validade || '';
    document.getElementById('edit-pacote-valor').value = pacote.valor || '';

    const container = document.getElementById('itens-editar-pacote');
    container.innerHTML = '';
    const itens = pacote.itens || [];
    if (itens.length > 0) {
        itens.forEach(i => adicionarItemPacote('editar', i.servicoId, i.sessoes));
    } else {
        adicionarItemPacote('editar');
    }

    const modal = document.getElementById('modal-editar-pacote');

    if (!modal) {
        alert('Modal de editar pacote não encontrado.');
        return;
    }

    document.body.appendChild(modal);
    modal.classList.remove('hidden');
}

function fecharModalEditarPacote() {
    const modal = document.getElementById('modal-editar-pacote');

    if (modal) {
        modal.classList.add('hidden');
    }

    const form = document.getElementById('form-editar-pacote');

    if (form) {
        form.reset();
    }
}
async function salvarEdicaoPacote(e) {
    e.preventDefault(); // Impede recarregamento da página

    const id = document.getElementById('edit-pacote-id').value;
    const nome = document.getElementById('edit-pacote-nome').value;
    const validade = document.getElementById('edit-pacote-validade').value;
    const valor = document.getElementById('edit-pacote-valor').value;
    const itens = coletarItensPacote('editar');

    if (itens.length === 0) {
        exibirMensagem('Adicione pelo menos um serviço com a quantidade de sessões.', 'info');
        return;
    }

    const params = new URLSearchParams();
    params.append('id', id);
    params.append('nome', nome);
    params.append('validade', validade);
    params.append('valor', valor);
    params.append('itens', JSON.stringify(itens));

    const btnSubmit = document.querySelector('#form-editar-pacote button[type="submit"]');
    const textoOriginal = btnSubmit.innerHTML;
    btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Atualizando...';
    btnSubmit.disabled = true;

    try {
        const res = await fetch('../api/pacotes/atualizar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (res.ok) {
            exibirMensagem('Pacote atualizado com sucesso!', 'success');
            fecharModalEditarPacote();
            carregarPacotesAdmin(); // Atualiza a lista na tela
        } else {
            const msg = await res.text();
            console.error('Erro ao atualizar pacote:\n' + msg);
            exibirMensagem('Erro ao atualizar pacote.', 'error');
        }
    } catch (erro) {
        console.error("Erro ao atualizar pacote:", erro);
    } finally {
        btnSubmit.innerHTML = textoOriginal;
        btnSubmit.disabled = false;
    }
}

async function excluirPacote(id, nome, totalSessoes) {
    try {
        const resClientes = await fetch('../api/clientes/listar');
        const clientes = await resClientes.json();

        // Um cliente está "em uso" deste pacote se tiver uma venda ativa (sessoesRestantes > 0)
        // cujo nome de pacote bate com o pacote que está sendo excluído.
        const clientesEmUso = clientes.filter(c =>
            (c.pacotes || []).some(pac => pac.pacoteNome === nome && pac.sessoesRestantes > 0)
        );

        if (clientesEmUso.length > 0) {

            let relatorio = `⚠️ RELATÓRIO DE USO: O pacote "${nome}" está ativo para ${clientesEmUso.length} cliente(s).\n\n`;

            clientesEmUso.forEach(c => {
                const pac = (c.pacotes || []).find(p => p.pacoteNome === nome && p.sessoesRestantes > 0);
                const faltam = pac ? pac.sessoesRestantes : 0;
                relatorio += `👤 Cliente: ${c.nome} | Faltam: ${faltam} sessão(ões)\n`;
            });

            relatorio += `\n🚨 DUPLA VERIFICAÇÃO: Excluir este pacote vai CANCELAR os planos destes clientes e eles perderão os banhos que faltam!`;
            relatorio += `\n\nPara FORÇAR a exclusão e cancelar os planos, digite a palavra: EXCLUIR`;

            const palavraSeguranca = prompt(relatorio);

            if (palavraSeguranca !== 'EXCLUIR') {
                exibirMensagem('Operação cancelada. O pacote e o saldo dos clientes estão seguros.', 'info');
                return;
            }

        } else {
            if (!(await exibirConfirmacao(`O pacote "${nome}" não está em uso por ninguém.\nDeseja excluí-lo definitivamente?`, {
                titulo: 'Excluir Pacote',
                icone: 'fa-box-open',
                textoConfirmar: 'Excluir',
                corConfirmar: '#dc3545'
            }))) {
                return;
            }
        }

        const params = new URLSearchParams();
        params.append('id', id);

        const resposta = await fetch('../api/pacotes/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Pacote excluído com sucesso!', 'success');
            // 🟢 CORREÇÃO: Chama a função certa para atualizar a lista na tela
            carregarPacotesAdmin();
        } else {
            const erroMsg = await resposta.text();
            console.error(`❌ Erro no servidor:\n${erroMsg}`);
        }

    } catch (erro) {
        console.error("Erro na exclusão:", erro);
        exibirMensagem('Falha de comunicação ao tentar gerar o relatório.', 'error');
    }
}

// ================= FLUXO DE VENDER PACOTE =================

function abrirModalVenderPacote(clienteId, clienteNome) {
    if (typeof fecharFocoCliente === 'function')
        fecharFocoCliente();

    // Assegura que o modal (criado no HTML) recebe os dados do cliente
    document.getElementById('id-cliente-pacote').value = clienteId;
    document.getElementById('nome-cliente-pacote').textContent = clienteNome;

    // Cada pacote é vendido para UM pet específico do cliente — preenche o select de pets
    const cliente = (typeof listaClientes !== 'undefined' ? listaClientes : []).find(c => c.id === clienteId);
    const pets = cliente?.pets || [];
    const selectPet = document.getElementById('select-pet-venda-pacote');

    if (pets.length === 0) {
        selectPet.innerHTML = '<option value="">⚠️ Este cliente não tem pet cadastrado</option>';
    } else {
        selectPet.innerHTML = '<option value="">-- Escolha o Pet --</option>' +
                pets.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
    }

    // Preenche o select com os pacotes que vieram do Banco de Dados
    const select = document.getElementById('select-pacote-venda');
    const pacotes = window.pacotesCadastrados || [];

    if (pacotes.length === 0) {
        select.innerHTML = '<option value="">Nenhum pacote cadastrado no sistema</option>';
    } else {
        select.innerHTML = '<option value="">-- Escolha um Pacote --</option>' +
                pacotes.map(p => `<option value="${p.id}">${p.nome} - R$ ${p.valor.toFixed(2)}</option>`).join('');
    }

    document.getElementById('modal-vender-pacote').classList.remove('hidden');
}

function fecharModalVenderPacote() {
    document.getElementById('modal-vender-pacote').classList.add('hidden');
}

async function confirmarVendaPacote() {
    const clienteId = document.getElementById('id-cliente-pacote').value;
    const petId = document.getElementById('select-pet-venda-pacote').value;
    const pacoteId = document.getElementById('select-pacote-venda').value;
    // 🟢 Captura a forma de pagamento selecionada no modal
    const formaPagamento = document.getElementById('forma-pagamento-pacote')?.value;

    if (!petId)
        return exibirMensagem('Por favor, selecione para qual pet é o pacote!', 'info');
    if (!pacoteId)
        return exibirMensagem('Por favor, selecione um pacote!', 'info');
    if (!formaPagamento)
        return exibirMensagem('Por favor, selecione a forma de pagamento!', 'info');

    const btn = document.querySelector('#modal-vender-pacote .btn-primary');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processando Venda...';
    btn.disabled = true;

    const params = new URLSearchParams();
    params.append('clienteId', clienteId);
    params.append('petId', petId);
    params.append('pacoteId', pacoteId);
    params.append('formaPagamento', formaPagamento);

    try {
        const res = await fetch('../api/clientes/vincular-pacote', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (res.ok) {

            fecharModalVenderPacote();

            await listarClientesBD();
            renderClientes();

            exibirMensagem('Venda registrada e pacote vinculado com sucesso!', 'success');

        } else {
            const erro = await res.json();
            exibirMensagem('Erro: ' + (erro.erro || 'Erro ao vincular pacote.'), 'error');
        }
    } catch (e) {
        console.error(e);
        exibirMensagem('Falha na comunicação com o servidor.', 'error');
    } finally {
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}
