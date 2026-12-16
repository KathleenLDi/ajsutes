// ==========================================
// LÓGICA DO ESTOQUE
// ==========================================
let listaEstoque = [];
let listaFornecedoresLocal = [];
let listaDespesas = [];
let produtoReposicaoAtual = null;
let isSalvandoProduto = false;

async function carregarDespesas() {
    try {
        const response = await fetch('../api/despesas/listar');
        if (response.ok) {
            listaDespesas = await response.json();
            if (typeof renderPagamentos === 'function')
                renderPagamentos();
        }
    } catch (e) {
        console.error("Erro ao carregar despesas:", e);
    }
}

async function carregarEstoque() {
    try {
        const response = await fetch('../api/estoque/listar');
        if (response.ok) {
            listaEstoque = await response.json();
            renderEstoque();
        }
    } catch (e) {
        console.error("Erro ao carregar estoque:", e);
    }
}

async function listarEstoque() {
    try {
        const response = await fetch('../api/estoque/listar');
        if (response.ok) {
            listaEstoque = await response.json();
        }
    } catch (e) {
        console.error("Erro ao carregar estoque:", e);
    }
}

function renderEstoque() {
    const el = document.getElementById('lista-estoque');
    if (!el)
        return;

    if (listaEstoque.length === 0) {
        el.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:#888;">Nenhum produto em estoque.</td></tr>`;
        return;
    }

    el.innerHTML = listaEstoque.map(item => {
        const isEstoqueBaixo = item.quantidadeAtual <= item.quantidadeMinima;

        const bgLinha = isEstoqueBaixo ? 'rgba(220,53,69,0.03)' : 'transparent';
        const corQtd = isEstoqueBaixo ? '#dc3545' : '#333';

        const badgeStatus = isEstoqueBaixo
                ? `<span style="background-color: rgba(220,53,69,0.15); color: #dc3545; border: 1px solid #dc3545; font-size: 0.75rem; padding: 4px 10px; border-radius: 12px; font-weight: 600;"><i class="fas fa-exclamation-triangle"></i> Faltando</span>`
                : `<span style="background-color: rgba(40,167,69,0.15); color: #28a745; border: 1px solid #c3e6cb; font-size: 0.75rem; padding: 4px 10px; border-radius: 12px; font-weight: 600;"><i class="fas fa-check"></i> Normal</span>`;

        return `
            <tr style="border-bottom: 1px solid #eee; background: ${bgLinha};">
                <td style="padding: 15px 10px;">
                    <div style="font-weight: 600; font-size: 1.05rem;">${item.produto.nome}</div>
                    <div style="font-size: 0.85rem; color: #888; margin-top: 3px;">R$ ${(item.produto.precoVenda || 0).toFixed(2)}</div>
                </td>
                <td style="padding: 15px 10px; color: #555; font-size: 0.9rem;">
                    ${item.produto.fornecedor ? item.produto.fornecedor.nome : '--'}
                </td>
                <td style="padding: 15px 10px; text-align: center; font-size: 1.3rem; font-weight: 700; color: ${corQtd};">
                    ${item.quantidadeAtual}
                </td>
                <td style="padding: 15px 10px; text-align: center;">
                    ${badgeStatus}
                    <div style="font-size: 0.75rem; color: #888; margin-top: 4px;">Min: ${item.quantidadeMinima}</div>
                </td>
                <td style="padding: 15px 10px; text-align: right;">
                    <div style="display: flex; gap: 8px; justify-content: flex-end; align-items: center;">
                        
                        <button onclick="excluirProduto(${item.produto.id})" style="background: transparent; color: #dc3545; border: none; padding: 6px 10px; border-radius: 6px; cursor: pointer; transition: 0.2s; font-size: 1.1rem; margin-right: 5px;" title="Excluir Produto">
                            <i class="fas fa-trash-alt"></i>
                        </button>


                        <button onclick="abrirModalReposicao(${item.produto.id}, '${item.produto.nome.replace(/'/g, "\\'")}', ${item.produto.precoCusto || 0}, '${item.produto.fornecedor ? item.produto.fornecedor.nome.replace(/'/g, "\\'") : 'Fornecedor não informado'}')" style="background: transparent; color: #28a745; border: 1px solid #28a745; padding: 6px 12px; border-radius: 6px; cursor: pointer; transition: 0.2s;" title="Repor Estoque e Gerar Despesa">
                            <i class="fas fa-plus"></i>
                        </button>

                        <button onclick="movimentarEstoque(${item.produto.id}, 'SAIDA')" style="background: transparent; color: #dc3545; border: 1px solid #dc3545; padding: 6px 12px; border-radius: 6px; cursor: pointer; transition: 0.2s;" title="Registrar Consumo">
                            <i class="fas fa-minus"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function abrirModalProduto() {
    const modal = document.getElementById('modal-produto');

    if (!modal) {
        alert('Erro: modal de produto não encontrado.');
        console.error('modal-produto não encontrado no HTML');
        return;
    }

    document.body.appendChild(modal);

    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100vw';
    modal.style.height = '100vh';
    modal.style.zIndex = '999999';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';

    if (typeof carregarFornecedoresParaModal === 'function') {
        carregarFornecedoresParaModal();
    }
}
function fecharModalProduto() {
    const modal = document.getElementById('modal-produto');

    if (!modal) {
        return;
    }

    modal.classList.add('hidden');
    modal.style.setProperty('display', 'none', 'important');

    const form = document.getElementById('form-produto');
    if (form) {
        form.reset();
    }
}

async function movimentarEstoque(produtoId, tipo) {
    const acao = tipo === 'ENTRADA' ? 'adicionar (Entrada)' : 'retirar (Consumo)';
    const qtd = prompt(`Quantas unidades deseja ${acao}?`);

    if (!qtd || isNaN(qtd) || parseInt(qtd) <= 0)
        return;

    try {
        const res = await fetch('../api/estoque/movimentar', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                produtoId: produtoId,
                tipoMovimento: tipo,
                quantidade: parseInt(qtd, 10)
            })
        });

        if (res.ok) {
            carregarEstoque();
        } else {
            console.error('Erro: ' + await res.text());
            exibirMensagem('Erro ao movimentar estoque.', 'error');
        }
    } catch (e) {
        console.error(e);
    }
}

async function carregarFornecedoresParaModal() {
    try {
        const response = await fetch('../api/fornecedores/listar');
        if (response.ok) {
            listaFornecedoresLocal = await response.json();
            const select = document.getElementById('prod-fornecedor');
            if (select) {
                select.innerHTML = '<option value="">Sem Fornecedor / Fabricação Própria</option>' +
                        listaFornecedoresLocal.map(f => `<option value="${f.id}">${f.nome}</option>`).join('');
            }
        }
    } catch (e) {
        console.error("Erro ao carregar fornecedores:", e);
    }
}

async function salvarProduto(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation(); // Impede que outros scripts disparem este mesmo form
    }

    // 2. Trava de memória (Semaforo)
    if (isSalvandoProduto)
        return;
    isSalvandoProduto = true;

    // 3. Desativa o botão visualmente (ajuste o seletor se necessário)
    const btnSalvar = document.querySelector('#form-produto button[type="submit"]');
    if (btnSalvar) {
        btnSalvar.disabled = true;
        btnSalvar.innerHTML = "Processando...";
    }

    const nomeProduto = document.getElementById('prod-nome').value;
    const qtdInicial = parseInt(document.getElementById('prod-qtd').value) || 0;

    const selectFornecedor = document.getElementById('prod-fornecedor');
    const fornecedorId = selectFornecedor ? selectFornecedor.value : '';
    let fornecedorNome = 'Fornecedor não informado';
    if (selectFornecedor && selectFornecedor.selectedIndex > 0) {
        fornecedorNome = selectFornecedor.options[selectFornecedor.selectedIndex].text;
    }

    const formProduto = document.getElementById('form-produto');
    const inputCusto = formProduto ? formProduto.querySelector('input[name="custoTotal"]') : document.querySelector('input[name="custoTotal"]');
    const custoDesmascaradoStr = desmascararMoeda(inputCusto ? inputCusto.value : '');
    const custoTotalNum = parseFloat(custoDesmascaradoStr) || 0;

    const selectForma = formProduto ? formProduto.querySelector('select[name="formaPagamento"]') : document.querySelector('select[name="formaPagamento"]');
    const formaPagamento = selectForma ? selectForma.value : 'DINHEIRO';

    const dados = new URLSearchParams();
    dados.append('nome', nomeProduto);
    dados.append('precoVenda', desmascararMoeda(document.getElementById('prod-preco').value));
    dados.append('fornecedorId', fornecedorId);
    dados.append('qtdInicial', document.getElementById('prod-qtd').value || '0');
    dados.append('qtdMinima', document.getElementById('prod-minimo').value || '5');
    dados.append('custoTotal', custoDesmascaradoStr);
    dados.append('formaPagamento', formaPagamento);

    try {
        const response = await fetch('../api/produto/cadastrar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: dados
        });

        if (response.ok) {
            fecharModalProduto();
            await carregarEstoque();

        } else {
            const err = await response.text();
            console.error("Erro ao salvar produto: " + err);
            exibirMensagem('Erro ao salvar produto.', 'error');
        }
    } catch (error) {
        console.error("Erro na requisição:", error);
        exibirMensagem("Erro de conexão ao tentar salvar o produto.", 'error');
    } finally {
        isSalvandoProduto = false;
        if (btnSalvar) {
            btnSalvar.disabled = false;
            btnSalvar.innerHTML = '<i class="fas fa-save"></i> Salvar Produto';
        }
    }
}

async function excluirProduto(produtoId) {
    if (!(await exibirConfirmacao('Tem certeza que deseja EXCLUIR este produto definitivamente? Esta ação não pode ser desfeita.', {
        titulo: 'Excluir Produto',
        icone: 'fa-trash-alt',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    }))) {
        return;
    }

    try {
        const res = await fetch('../api/produto/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: `id=${produtoId}`
        });

        if (res.ok) {
            carregarEstoque();
        } else {
            console.error("Não foi possível excluir: " + await res.text());
            exibirMensagem('Não foi possível excluir', 'error');
        }
    } catch (e) {
        console.error("Erro de comunicação ao excluir produto:", e);
    }
}

function desmascararMoeda(valorMascara) {
    if (!valorMascara)
        return '0.00';
    let limpo = valorMascara.replace(/R\$\s?/g, '').replace(/\./g, '').replace(',', '.').trim();
    return limpo || '0.00';
}

// ==========================================
// LÓGICA DE FORNECEDORES (CONFIGURAÇÕES)
// ==========================================

async function listarFornecedores() {
    try {
        const response = await fetch('../api/fornecedores/listar');
        if (response.ok) {
            listaFornecedoresLocal = await response.json();
        }
    } catch (e) {
        console.error("Erro ao carregar fornecedores:", e);
    }
}

async function carregarFornecedoresConfig() {
    const el = document.getElementById('tbody-fornecedores-config');
    if (!el)
        return;

    try {
        const response = await fetch('../api/fornecedores/listar');
        if (response.ok) {
            listaFornecedoresLocal = await response.json();

            if (listaFornecedoresLocal.length === 0) {
                el.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:#888;">Nenhum fornecedor cadastrado.</td></tr>`;
                return;
            }

            el.innerHTML = listaFornecedoresLocal.map(f => `
                <tr style="border-bottom: 1px solid #e6ddc8;">
                    <td style="padding: 12px;">
                        <div style="font-weight: 600; color: #1b1b1b;">${f.nome}</div>
                        <div style="font-size: 0.75rem; color: #6c6252;">${f.email || 'Sem e-mail'}</div>
                    </td>
                    <td style="padding: 12px; color: #6c6252; font-size: 0.85rem;">${f.cnpj || '--'}</td>
                    <td style="padding: 12px; color: #6c6252; font-size: 0.85rem;">${f.telefone || '--'}</td>
                    <td style="padding: 12px; color: #6c6252; font-size: 0.75rem;">
                        ${f.endereco ? `${f.endereco.cidade} - ${f.endereco.uf}` : 'Sem endereço'}
                    </td>
                    <td style="padding: 12px; text-align: right;">
                        <button onclick="editarFornecedor(${f.id})" style="background: transparent; border: none; color: #007bff; cursor: pointer;" title="Editar">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="excluirFornecedor(${f.id})" style="background: transparent; border: none; color: #dc3545; cursor: pointer; margin-left: 10px;" title="Excluir">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        }
    } catch (e) {
        console.error("Erro ao carregar fornecedores:", e);
    }
}

function abrirModalFornecedor() {
    const modal = document.getElementById('modal-fornecedor');

    if (!modal) {
        alert('Modal de fornecedor não encontrado.');
        return;
    }

    document.body.appendChild(modal);
    modal.classList.remove('hidden');
}

function fecharModalFornecedor() {
    const modal = document.getElementById('modal-fornecedor');

    if (modal) {
        modal.classList.add('hidden');
    }

    const form = document.getElementById('form-fornecedor');
    if (form) {
        form.reset();
    }

    const idField = document.getElementById('forn-id');
    if (idField) {
        idField.value = '';
    }
}
function prepararNovoFornecedor() {
    fecharModalFornecedor();
    document.querySelector('#modal-fornecedor h3').innerHTML = '<i class="fas fa-truck" style="color:#C9A96E; margin-right: 8px;"></i> Novo Fornecedor';
    abrirModalFornecedor();
}

function editarFornecedor(id) {
    const forn = listaFornecedoresLocal.find(f => f.id === id);
    if (!forn)
        return;

    // Preenche os inputs com os dados que vieram do Java
    const idField = document.getElementById('forn-id');
    if (idField)
        idField.value = forn.id;

    document.getElementById('forn-nome').value = forn.nome;
    document.getElementById('forn-cnpj').value = forn.cnpj || '';
    document.getElementById('forn-tel').value = forn.telefone || '';
    document.getElementById('forn-email').value = forn.email || '';

    if (forn.endereco) {
        const p = 'forn';
        document.getElementById(`cep-${p}`).value = forn.endereco.cep || '';
        document.getElementById(`logradouro-${p}`).value = forn.endereco.logradouro || '';
        document.getElementById(`numero-${p}`).value = forn.endereco.numero || '';
        document.getElementById(`bairro-${p}`).value = forn.endereco.bairro || '';
        document.getElementById(`cidade-${p}`).value = forn.endereco.cidade || '';
        document.getElementById(`uf-${p}`).value = forn.endereco.uf || '';
        document.getElementById(`complemento-${p}`).value = forn.endereco.complemento || '';
    }

    // Muda o título do Modal
    document.querySelector('#modal-fornecedor h3').innerHTML = '<i class="fas fa-edit" style="color:#007bff; margin-right: 8px;"></i> Editar Fornecedor';
    abrirModalFornecedor();
}

async function salvarFornecedor(e) {
    e.preventDefault();

    // Vê se existe um ID preenchido. Se sim = Atualizar. Se não = Cadastrar.
    const idField = document.getElementById('forn-id');
    const id = idField ? idField.value : '';
    const rota = id ? 'atualizar' : 'cadastrar';

    const dados = new URLSearchParams();
    if (id)
        dados.append('id', id);
    dados.append('nome', document.getElementById('forn-nome').value);
    dados.append('cnpj', document.getElementById('forn-cnpj').value);
    dados.append('telefone', document.getElementById('forn-tel').value);
    dados.append('email', document.getElementById('forn-email').value);
    const prefixo = 'forn';
    const camposEnd = ['cep', 'logradouro', 'numero', 'bairro', 'cidade', 'uf', 'complemento'];

    camposEnd.forEach(campo => {
        const el = document.getElementById(`${campo}-${prefixo}`);
        if (el)
            dados.append(campo, el.value);
    });

    try {
        const response = await fetch(`../api/fornecedor/${rota}`, {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: dados
        });

        if (response.ok) {
            fecharModalFornecedor();
            exibirMensagem(id ? 'Dados atualizados com sucesso!' : 'Fornecedor guardado com sucesso!', 'success');

            await carregarFornecedoresConfig();

            if (typeof carregarFornecedoresParaModal === 'function') {
                carregarFornecedoresParaModal();
            }
        } else {
            console.error("Erro: " + await response.text());
            exibirMensagem(`Erro ao ${rota}.` , 'error');
        }
    } catch (error) {
        console.error("Erro na requisição:", error);
    }
}

async function excluirFornecedor(id) {
    if (!(await exibirConfirmacao('Tem certeza que deseja excluir este fornecedor?\nEsta ação não poderá ser desfeita.', {
        titulo: 'Excluir Fornecedor',
        icone: 'fa-truck',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    })))
        return;

    try {
        const response = await fetch(`../api/fornecedor/excluir?id=${id}`, {
            method: 'POST'
        });

        if (response.ok) {
            await carregarFornecedoresConfig();
            if (typeof carregarFornecedoresParaModal === 'function') {
                await carregarFornecedoresParaModal();
            }
            exibirMensagem("Fornecedor removido com sucesso!", 'success');
        } else {
            const erroMsg = await response.text();
            console.error(erroMsg || "Erro ao excluir fornecedor.");
            exibirMensagem('Erro ao excluir fornecedor', 'error');
        }
    } catch (error) {
        console.error("Erro na requisição:", error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const cepForn = document.getElementById('cep-forn');
    if (cepForn) {
        cepForn.addEventListener('input', (e) => {
            // Aplica máscara 00000-000
            let v = e.target.value.replace(/\D/g, "");
            v = v.replace(/^(\d{5})(\d)/, "$1-$2");
            e.target.value = v.substring(0, 9);

            // Chama sua função buscarCEP com o prefixo 'forn'
            if (v.length === 9) {
                buscarCEP(v, 'forn');
            }
        });
    }
});
// ==========================================
// LÓGICA DE DESPESA 
// ==========================================

async function abrirModalDespesa() {
    const modal = document.getElementById('modal-despesa-manual');
    if (modal) {
        document.getElementById('form-despesa-manual').reset();
        await listarFornecedores();
        modal.classList.remove('hidden');
    }
}

function fecharModalDespesa() {
    const modal = document.getElementById('modal-despesa-manual');
    if (modal)
        modal.classList.add('hidden');
}

async function salvarDespesaManual(e) {
    e.preventDefault();
    const form = e.target;
    const dados = new URLSearchParams();

    dados.append('descricao', form.descricao.value);

    let valorCru = form.valor.value.replace(/R\$\s?/g, '').replace(/\./g, '').replace(',', '.').trim();
    if (!valorCru)
        valorCru = '0.00';

    dados.append('valor', valorCru);
    dados.append('status', form.status.value);

    // Se o fornecedor ficar vazio, enviamos 'Diversos'
    dados.append('fornecedor', form.fornecedor.value || 'Diversos');
    dados.append('formaPagamento', form.formaPagamento.value);
    if (form.dataVencimento && form.dataVencimento.value) {
        dados.append('dataVencimento', form.dataVencimento.value);
    }

    try {
        const res = await fetch('../api/despesas/cadastrar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: dados
        });

        if (res.ok) {
            fecharModalDespesa();
            await carregarDespesas(); // Atualiza a aba na hora!
            exibirMensagem('Despesa cadastrada.', 'success');
        } else {
            exibirMensagem("Erro ao lançar a despesa.", 'error');
        }
    } catch (err) {
        console.error("Erro na comunicação:", err);
    }
}

function filtrarFornecedoresDropdown() {
    const input = document.getElementById('despesa-fornecedor');
    const dropdown = document.getElementById('dropdown-fornecedores');
    if (!input || !dropdown)
        return;

    const filtro = input.value.toLowerCase();
    const fornecedoresAtuais = typeof listaFornecedoresLocal !== 'undefined' ? listaFornecedoresLocal : [];

    const filtrados = fornecedoresAtuais.filter(f => f.nome.toLowerCase().includes(filtro));

    if (filtrados.length === 0) {
        dropdown.classList.add('hidden');
        return;
    }

    dropdown.innerHTML = filtrados.map(f => `
        <li onclick="selecionarFornecedorDropdown('${f.nome}')" style="padding: 10px 15px; color: #1b1b1b; cursor: pointer; border-bottom: 1px solid #e6ddc8; transition: 0.2s; font-size: 0.9rem;" onmouseover="this.style.background='#f2ece0'; this.style.color='#a3814a';" onmouseout="this.style.background='transparent'; this.style.color='#1b1b1b';">
            <i class="fas fa-building" style="color:#C9A96E; margin-right: 8px;"></i> ${f.nome}
        </li>
    `).join('');

    dropdown.classList.remove('hidden');
}

function selecionarFornecedorDropdown(nome) {
    const input = document.getElementById('despesa-fornecedor');
    const dropdown = document.getElementById('dropdown-fornecedores');

    if (input)
        input.value = nome;
    if (dropdown)
        dropdown.classList.add('hidden');
}

document.addEventListener('click', function (e) {
    const input = document.getElementById('despesa-fornecedor');
    const dropdown = document.getElementById('dropdown-fornecedores');

    const inputCliente = document.getElementById('venda-cliente');
    const dropdownCliente = document.getElementById('dropdown-clientes-venda');

    if (input && dropdown && e.target !== input && !dropdown.contains(e.target)) {
        dropdown.classList.add('hidden');
    }

    if (inputCliente && dropdownCliente && e.target !== inputCliente && !dropdownCliente.contains(e.target)) {
        dropdownCliente.classList.add('hidden');
    }
});

// =====================================================================
// ABRIR E FECHAR O MODAL DE REPOSIÇÃO
// =====================================================================
function abrirModalReposicao(produtoId, nomeProduto, precoCusto, nomeFornecedor) {
    produtoReposicaoAtual = {
        id: produtoId,
        nome: nomeProduto,
        custo: precoCusto || 0,
        fornecedor: nomeFornecedor || 'Fornecedor não informado' //
    };

    document.getElementById('reposicao-nome-produto').innerText = nomeProduto;
    document.getElementById('reposicao-qtd').value = 1;

    calcularCustoReposicao();

    document.getElementById('modal-reposicao').classList.remove('hidden');
}

function fecharModalReposicao() {
    document.getElementById('modal-reposicao').classList.add('hidden');
    produtoReposicaoAtual = null;
}

// =====================================================================
// CALCULAR CUSTO EM TEMPO REAL (Chamado ao digitar a Qtd)
// =====================================================================
function calcularCustoReposicao() {
    if (!produtoReposicaoAtual)
        return;

    const qtd = parseInt(document.getElementById('reposicao-qtd').value) || 0;
    const custoTotal = qtd * produtoReposicaoAtual.custo;

    document.getElementById('reposicao-custo').value = custoTotal.toFixed(2).replace('.', ',');
}

// =====================================================================
// CONFIRMAR REPOSIÇÃO (Gera a Requisição para o Java)
// =====================================================================
async function confirmarReposicao() {
    if (!produtoReposicaoAtual)
        return;

    const quantidade = parseInt(document.getElementById('reposicao-qtd').value);

    if (isNaN(quantidade) || quantidade <= 0) {
        exibirMensagem('Quantidade inválida. Digite um número maior que zero.' , 'info');
        return;
    }

    let valorSujo = document.getElementById('reposicao-custo').value;

    if (!valorSujo || valorSujo.trim() === '') {
        exibirMensagem('Custo Total não pode ficar vazio! Digite o valor da despesa.', 'info');
        return;
    }

    let valorLimpo = valorSujo.replace(/[^\d,.-]/g, '').trim();
    if (valorLimpo.includes(',')) {
        valorLimpo = valorLimpo.replace(/\./g, '').replace(',', '.');
    }
    const custoTotal = parseFloat(valorLimpo);

    if (isNaN(custoTotal) || custoTotal <= 0) {
        exibirMensagem('O Custo Total calculado deu Zero ou é inválido. Verifique o valor digitado.', 'info');
        return;
    }

    try {
        const payloadEstoque = {
            produtoId: produtoReposicaoAtual.id,
            tipoMovimento: "ENTRADA",
            quantidade: quantidade,
            dataMovimento: new Date().toISOString()
        };

        const respEstoque = await fetch('../api/estoque/movimentar', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payloadEstoque)
        });

        if (!respEstoque.ok) {
            const erroBackend = await respEstoque.text();
            throw new Error(`Falha no estoque. Detalhes: ${erroBackend}`);
        }

        const agoraRep = new Date();
        const hojeRepIso = `${agoraRep.getFullYear()}-${String(agoraRep.getMonth() + 1).padStart(2, '0')}-${String(agoraRep.getDate()).padStart(2, '0')}`;
        const payloadDespesa = new URLSearchParams();
        payloadDespesa.append('descricao', `Reposição de Estoque: ${quantidade}x ${produtoReposicaoAtual.nome}`);
        payloadDespesa.append('valor', custoTotal.toFixed(2));
        payloadDespesa.append('fornecedor', 'Reposição Interna');
        payloadDespesa.append('formaPagamento', 'DINHEIRO');
        payloadDespesa.append('status', 'PAGO');
        payloadDespesa.append('dataVencimento', hojeRepIso);

        const respDespesa = await fetch('../api/despesas/cadastrar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: payloadDespesa.toString()
        });

        if (!respDespesa.ok) {
            exibirMensagem('O estoque foi atualizado, mas ocorreu um erro ao gerar a despesa financeira. Verifique a tela de Despesas.', 'info');
            return;
        }

        exibirMensagem('Estoque reposto e despesa gerada com sucesso!', 'success');

        fecharModalReposicao();

        if (typeof carregarEstoque === 'function') {
            await carregarEstoque();
        }
        if (typeof carregarDespesas === 'function') {
            await carregarDespesas();
        }

    } catch (erro) {
        console.error("Erro na reposição:", erro);
        exibirMensagem('Erro ao tentar repor o produto.', 'error');
    }
}

async function gerarRelatorioEstoque() {
    const dados = listaEstoque;

    if (dados.length === 0) {
        exibirMensagem('Não há dados de estoque para gerar o relatório no momento.', 'info');
        return;
    }

    const janelaPrint = window.open('', '_blank');

    let html = `
        <html>
        <head>
            <title>Relatório de Estoque - Cantinho do Banho</title>
            <style>
                @media print {
                    @page { margin: 1cm; }
                    body { -webkit-print-color-adjust: exact; }
                }
                body { font-family: 'Segoe UI', Arial, sans-serif; padding: 20px; color: #333; line-height: 1.4; }
                .header { text-align: center; border-bottom: 3px solid #C9A96E; padding-bottom: 15px; margin-bottom: 25px; }
                .header h1 { margin: 0; color: #1a1a1a; text-transform: uppercase; letter-spacing: 2px; }
                .header p { margin: 5px 0; color: #666; font-size: 0.9rem; }
                
                table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                th { background: #1a1a1a; color: #C9A96E; padding: 12px 10px; text-align: left; font-size: 0.85rem; }
                td { padding: 10px; border-bottom: 1px solid #eee; font-size: 0.85rem; }
                tr:nth-child(even) { background: #fafafa; }
                
                .badge { padding: 4px 8px; border-radius: 4px; font-size: 0.7rem; font-weight: bold; text-transform: uppercase; }
                .critico { background: #fdecea; color: #dc3545; border: 1px solid #dc3545; }
                .ok { background: #eaf7ed; color: #28a745; border: 1px solid #28a745; }
                
                .footer { position: fixed; bottom: 0; width: 100%; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #eee; padding-top: 5px; }
                .resumo { margin-top: 20px; display: flex; gap: 20px; justify-content: flex-end; font-weight: bold; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Cantinho do Banho</h1>
                <h2>Relatório Geral de Estoque</h2>
                <p>Emissão: ${new Date().toLocaleString('pt-BR')}</p>
            </div>

            <table>
                <thead>
                    <tr>
                        <th style="width: 5%">ID</th>
                        <th style="width: 35%">Produto</th>
                        <th style="width: 20%">Fornecedor</th>
                        <th style="width: 10%">Qtd. Atual</th>
                        <th style="width: 10%">Mínimo</th>
                        <th style="width: 20%">Situação</th>
                    </tr>
                </thead>
                <tbody>
    `;

    let itensCriticos = 0;

    dados.forEach(item => {
        // Mapeia os campos do seu modelo (Estoque -> Produto -> Fornecedor)
        const produto = item.produto || {};
        const fornecedorNome = produto.fornecedor ? (produto.fornecedor.razaoSocial || produto.fornecedor.nome) : 'Não informado';
        const isCritico = item.quantidadeAtual <= item.quantidadeMinima;

        if (isCritico)
            itensCriticos++;

        html += `
            <tr>
                <td>#${produto.id || '---'}</td>
                <td><strong>${produto.nome || 'Produto Sem Nome'}</strong></td>
                <td>${fornecedorNome}</td>
                <td style="text-align: center;">${item.quantidadeAtual}</td>
                <td style="text-align: center;">${item.quantidadeMinima}</td>
                <td>
                    <span class="badge ${isCritico ? 'critico' : 'ok'}">
                        ${isCritico ? 'Reposição Necessária' : 'Estoque Normal'}
                    </span>
                </td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>

            <div class="resumo">
                <span>Total de Itens: ${dados.length}</span>
                <span style="color: ${itensCriticos > 0 ? '#dc3545' : '#28a745'}">
                    Itens Críticos: ${itensCriticos}
                </span>
            </div>

            <div class="footer">
                Relatório gerado por Filipe Alves Santos - Sistema Cantinho do Banho
            </div>

            <script>
                window.onload = () => {
                    window.print();
                    // Opcional: window.close(); // Fecha a aba após imprimir
                };
            </script>
        </body>
        </html>
    `;

    janelaPrint.document.write(html);
    janelaPrint.document.close();
}