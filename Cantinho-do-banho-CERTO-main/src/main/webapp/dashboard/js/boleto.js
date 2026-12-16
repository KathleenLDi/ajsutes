// =====================================================================
// MÓDULO DE VENDAS MANUAIS
// =====================================================================

function renderVendasManuais(listaVendas) {
    window.vendasAtual = listaVendas || [];
    if (typeof renderClientes === 'function')
        renderClientes();
    if (typeof renderPetsHistorico === 'function')
        renderPetsHistorico();

    // Garante que o Histórico Geral do Dashboard também reflita a venda imediatamente,
    // já que ele depende de window.vendasAtual mas não é notificado quando ele muda aqui.
    if (typeof renderDashboard === 'function' && !document.getElementById('page-dashboard')?.classList.contains('hidden')) {
        renderDashboard();
    }

    const container = document.getElementById('lista-vendas-nf');
    if (!container)
        return;

    // As vendas de pacote têm uma entidade própria para controlar as sessões.
    // Elas entram apenas na tabela visual de Vendas; não são copiadas para
    // window.vendasAtual, evitando duplicidade no Controle Financeiro.
    const vendasPacotesTabela = (typeof listaVendasPacotes !== 'undefined' ? listaVendasPacotes : []).map(v => ({
        id: v.id,
        descricao: `Pacote: ${v.pacoteNome || 'Pacote'}${v.petNome ? ` (Pet: ${v.petNome})` : ''}`,
        tipo: 'PACOTE',
        cliente: v.clienteNome || 'Cliente',
        valor: v.valorPago || 0,
        formaPagamento: v.formaPagamento || '',
        data: v.dataVenda || '',
        _vendaPacote: true
    }));
    let vendasFiltradas = [...window.vendasAtual, ...vendasPacotesTabela];
    const busca = (document.getElementById('busca-vendas-nf')?.value || '').toLowerCase();

    if (busca) {
        vendasFiltradas = vendasFiltradas.filter(v =>
            (v.descricao || '').toLowerCase().includes(busca) ||
                    (v.cliente || v.clienteNome || '').toLowerCase().includes(busca)
        );
    }

    if (vendasFiltradas.length === 0) {
        container.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 30px; color:#888;">Nenhuma venda encontrada.</td></tr>`;
        return;
    }

    container.innerHTML = vendasFiltradas.sort((a, b) => (b.data || '').localeCompare(a.data || '')).map(v => {
        let dt = v.data || v.dataVenda || '';
        if (dt.includes('T'))
            dt = dt.split('T')[0];
        const dataStr = dt ? dt.split('-').reverse().join('/') : '--/--/----';

        let valorFloat = parseFloat(String(v.valor || v.valorTotal || 0).replace(',', '.'));
        const valorFmt = parseFloat(valorFloat).toFixed(2).replace('.', ',');

        const clienteNome = v.cliente || v.clienteNome || 'Consumidor Final';
        const descricao = v.descricao || (v.itens ? v.itens.map(i => i.nome).join(', ') : 'Venda de Produtos');

        // BOTÃO DO PDF DE RECIBO
        const btnPdf = v._vendaPacote ? '' : `
            <button onclick="gerarComprovanteVenda(${v.id}); event.stopPropagation();" title="Imprimir Recibo da Venda" style="background: none; border: 1px solid rgb(51, 51, 51); color: rgb(136, 136, 136); border-radius: 6px; padding: 5px 10px; font-size: 0.72rem; cursor: pointer; transition: 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 4px;" onmouseover="this.style.borderColor = '#C9A96E';this.style.color = '#C9A96E'" onmouseout="this.style.borderColor = '#333';this.style.color = '#888'">
                <i class="fas fa-file-pdf"></i> PDF
            </button>
        `;

        const btnEditar = v._vendaPacote ? '' : `
            <button onclick="abrirModalEditarVenda(${v.id}); event.stopPropagation();" title="Editar Venda" style="background: none; border: 1px solid #17a2b8; color: #17a2b8; border-radius: 6px; padding: 5px 10px; font-size: 0.72rem; cursor: pointer; transition: 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 4px;" onmouseover="this.style.background='#17a2b822'" onmouseout="this.style.background='transparent'">
                <i class="fas fa-edit"></i>
            </button>
        `;

        const btnExcluir = v._vendaPacote
                ? `<span style="color:#17a2b8;font-size:.72rem;white-space:nowrap"><i class="fas fa-link"></i> Vinculado ao pet</span>`
                : `
            <button onclick="excluirVenda(${v.id}); event.stopPropagation();" title="Excluir Venda" style="background: none; border: 1px solid #dc3545; color: #dc3545; border-radius: 6px; padding: 5px 10px; font-size: 0.72rem; cursor: pointer; transition: 0.2s; display: inline-flex; align-items: center; justify-content: center; gap: 4px;" onmouseover="this.style.background='#dc354522'" onmouseout="this.style.background='transparent'">
                <i class="fas fa-trash-alt"></i>
            </button>
        `;

        return `
        <tr style="border-bottom: 1px solid #222;">
            <td style="color: #aaa;">${dataStr}</td>
            <td><strong>${clienteNome}</strong></td>
            <td>${descricao}</td>
            <td style="color:#28a745; font-weight:bold;">R$ ${valorFmt}</td>
            <td style="text-align: right; display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">${btnPdf}${btnEditar}${btnExcluir}</td>
        </tr>`;
    }).join('');
}

function abrirModalEditarVenda(id) {
    const venda = (window.vendasAtual || []).find(v => String(v.id) === String(id));
    if (!venda) {
        exibirMensagem('Venda não encontrada.', 'error');
        return;
    }

    let valorFloat = parseFloat(String(venda.valor || venda.valorTotal || 0).replace(',', '.'));

    const descricaoLimpa = venda.descricaoBase || String(venda.descricao || '').replace(/^(\d+x\s+)+/i, '').trim();

    document.getElementById('edit-venda-id').value = venda.id;
    document.getElementById('edit-venda-cliente').value = venda.cliente || venda.clienteNome || '';
    document.getElementById('edit-venda-descricao').value = descricaoLimpa;
    document.getElementById('edit-venda-valor').value = valorFloat.toFixed(2);
    document.getElementById('edit-venda-forma-pag').value = venda.formaPagamento || venda.formaPag || 'DINHEIRO';

    document.getElementById('modal-editar-venda').classList.remove('hidden');
}

function fecharModalEditarVenda() {
    document.getElementById('modal-editar-venda').classList.add('hidden');
    document.getElementById('form-editar-venda').reset();
}

async function salvarEdicaoVenda(event) {
    event.preventDefault();

    const id = document.getElementById('edit-venda-id').value;
    const clienteNome = document.getElementById('edit-venda-cliente').value.trim() || 'Consumidor Final';
    const descricao = document.getElementById('edit-venda-descricao').value.trim();
    const valorTotal = parseFloat(document.getElementById('edit-venda-valor').value) || 0;
    const formaPagamento = document.getElementById('edit-venda-forma-pag').value;

    if (!descricao) {
        exibirMensagem('Informe a descrição da venda.', 'info');
        return;
    }

    const btnSubmit = document.querySelector('#form-editar-venda button[type="submit"]');
    const textoOriginal = btnSubmit.innerHTML;
    btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
    btnSubmit.disabled = true;

    try {
        const params = new URLSearchParams();
        params.append('id', id);
        params.append('clienteNome', clienteNome);
        params.append('descricao', descricao);
        params.append('valorTotal', valorTotal);
        params.append('formaPagamento', formaPagamento);

        const resposta = await fetch('../api/vendas/atualizar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Venda atualizada com sucesso!', 'success');
            fecharModalEditarVenda();

            const respLista = await fetch('../api/vendas-manuais/listar');
            const vendasDoBanco = await respLista.json();
            renderVendasManuais(vendasDoBanco);
        } else {
            const erroTexto = await resposta.text();
            let detalhe = '';
            try {
                detalhe = JSON.parse(erroTexto).erro || '';
            } catch (parseErr) {
                detalhe = erroTexto;
            }
            exibirMensagem('Erro ao atualizar venda' + (detalhe ? ': ' + detalhe : '.'), 'error');
        }
    } catch (erro) {
        console.error('Erro ao atualizar venda:', erro);
        exibirMensagem('Falha de conexão ao atualizar venda.', 'error');
    } finally {
        btnSubmit.innerHTML = textoOriginal;
        btnSubmit.disabled = false;
    }
}

async function excluirVenda(id) {
    const venda = (window.vendasAtual || []).find(v => String(v.id) === String(id));
    const descricaoVenda = venda ? (venda.descricao || 'esta venda') : 'esta venda';

    if (!(await exibirConfirmacao(`Tem certeza que deseja excluir "${descricaoVenda}"? Se for uma venda de produto, a quantidade volta para o estoque.`, {
        titulo: 'Excluir Venda',
        icone: 'fa-trash-alt',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    }))) {
        return;
    }

    try {
        const params = new URLSearchParams();
        params.append('id', id);

        const resposta = await fetch('../api/vendas/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Venda excluída com sucesso!', 'success');

            const respLista = await fetch('../api/vendas-manuais/listar');
            const vendasDoBanco = await respLista.json();
            renderVendasManuais(vendasDoBanco);
        } else {
            const erroTexto = await resposta.text();
            let detalhe = '';
            try {
                detalhe = JSON.parse(erroTexto).erro || '';
            } catch (parseErr) {
                detalhe = erroTexto;
            }
            exibirMensagem('Erro ao excluir venda' + (detalhe ? ': ' + detalhe : '.'), 'error');
        }
    } catch (erro) {
        console.error('Erro ao excluir venda:', erro);
        exibirMensagem('Falha de conexão ao excluir venda.', 'error');
    }
}

function gerarComprovanteVenda(idVenda) {
    const vendasManuais = typeof window.vendasAtual !== 'undefined' ? window.vendasAtual : [];
    const venda = vendasManuais.find(v => String(v.id) === String(idVenda));

    if (!venda) {
        exibirMensagem('Venda não encontrada para gerar o PDF.', 'info');
        return;
    }

    let dataLimpa = venda.data || venda.dataVenda || '';
    if (dataLimpa.includes('T'))
        dataLimpa = dataLimpa.split('T')[0];
    const dataFmt = typeof fd === 'function' ? fd(dataLimpa) : dataLimpa.split('-').reverse().join('/');

    let valorFloat = parseFloat(String(venda.valor || venda.valorTotal || 0).replace(',', '.'));

    const clienteNome = venda.cliente || venda.clienteNome || 'Consumidor Final';
    const formaPag = (venda.formaPagamento || venda.formaPag || 'Não informada').replace('_', ' ');

    // Monta as linhas da tabela de itens (caso seja carrinho com vários produtos)
    let itensHtml = '';
    if (venda.itens && venda.itens.length > 0) {
        venda.itens.forEach(item => {
            const precoUni = parseFloat(item.preco || item.valorUnitario || 0);
            const qtd = parseInt(item.quantidade || 1);
            const subtotal = parseFloat(item.subtotal || (precoUni * qtd) || 0);

            itensHtml += `
                <tr>
                    <td style="padding: 8px 8px; border-bottom: 1px solid #eee;">${qtd}x</td>
                    <td style="padding: 8px 8px; border-bottom: 1px solid #eee;"><strong>${item.nome || item.nomeProduto}</strong></td>
                    <td style="padding: 8px 8px; border-bottom: 1px solid #eee; text-align: right;">R$ ${precoUni.toFixed(2).replace('.', ',')}</td>
                    <td style="padding: 8px 8px; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">R$ ${subtotal.toFixed(2).replace('.', ',')}</td>
                </tr>
            `;
        });
    } else {
        // Fallback caso a venda seja simples e não possua o array "itens"
        itensHtml = `
            <tr>
                <td style="padding: 8px 8px; border-bottom: 1px solid #eee;">1x</td>
                <td style="padding: 8px 8px; border-bottom: 1px solid #eee;"><strong>${venda.descricao || 'Produtos da Loja'}</strong></td>
                <td style="padding: 8px 8px; border-bottom: 1px solid #eee; text-align: right;">R$ ${valorFloat.toFixed(2).replace('.', ',')}</td>
                <td style="padding: 8px 8px; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">R$ ${valorFloat.toFixed(2).replace('.', ',')}</td>
            </tr>
        `;
    }

    let body = `
        <div class="ph">
            <div class="pt">🐾 Cantinho do Banho</div>
            <div class="ps">Recibo de Venda Balcão · #${venda.id || 'S/N'}</div>
        </div>
        
        <div style="background:#f8f6f2; border-radius:7px; padding:16px; margin-bottom:20px; border:1px solid #e8e0d0;">
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <tr>
                    <td style="padding: 6px 0; border-bottom: 1px dashed #ddd; width: 50%;">
                        <strong style="color: #555;">Cliente / Consumidor:</strong> <br>
                        <span style="font-size: 15px; color: #111; font-weight: bold;"><i class="fas fa-user" style="color: #C9A96E; font-size: 13px;"></i> ${clienteNome}</span>
                    </td>
                    <td style="padding: 6px 0; border-bottom: 1px dashed #ddd; width: 50%;">
                        <strong style="color: #555;">Data da Compra:</strong> <br>
                        <span style="font-size: 14px; color: #333;">${dataFmt}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 10px 0 0 0; width: 50%;">
                        <strong style="color: #555;">Forma de Pagamento:</strong> <br>
                        <span style="color: #333;">${formaPag}</span>
                    </td>
                    <td style="padding: 10px 0 0 0; width: 50%;">
                        <strong style="color: #555;">Vendedor/Caixa:</strong> <br>
                        <span style="color: #333;">${venda.vendedor || venda.funcionario || 'Administração'}</span>
                    </td>
                </tr>
            </table>
        </div>

        <div class="sec">Itens Adquiridos</div>
        
        <table style="margin-bottom: 25px; width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
                <tr style="background: #f1f1f1;">
                    <th style="padding: 10px 8px; text-align: left; border-radius: 4px 0 0 4px;">Qtd</th>
                    <th style="padding: 10px 8px; text-align: left;">Produto / Descrição</th>
                    <th style="padding: 10px 8px; text-align: right;">V. Unit.</th>
                    <th style="padding: 10px 8px; text-align: right; border-radius: 0 4px 4px 0;">Subtotal</th>
                </tr>
            </thead>
            <tbody>
                ${itensHtml}
            </tbody>
        </table>

        <div style="background: #fafaf8; padding: 15px; border-radius: 6px; border: 1px solid #eee; display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
                <span style="display: block; font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Forma de Pagamento</span>
                <strong style="color: #333; font-size: 13px;">${formaPag}</strong>
            </div>
            <div style="text-align: right;">
                <span style="display: block; font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Total da Compra</span>
                <strong style="color: #28a745; font-size: 18px;">R$ ${valorFloat.toFixed(2).replace('.', ',')}</strong>
            </div>
        </div>
        
        <div style="margin-top: 40px; text-align: center; color: #888; font-size: 11px; border-top: 1px solid #eee; padding-top: 15px;">
            Documento gerado em ${new Date().toLocaleString('pt-BR')} <br>
            <strong>🐾 Cantinho do Banho</strong> - Volte sempre!
        </div>
    `;

    if (typeof pdfWin === 'function') {
        pdfWin('Recibo_Venda_' + idVenda, body);
    } else {
        exibirMensagem('Função de PDF não encontrada no sistema.', 'info');
    }
}

// =====================================================================
// LÓGICA DO MODAL DE VENDAS MANUAIS (COMBOBOX DE PRODUTOS)
// =====================================================================

function carregarProdutosParaVenda() {
    const datalist = document.getElementById('lista-produtos-venda');
    if (!datalist)
        return;

    const produtos = typeof listaEstoque !== 'undefined' ? listaEstoque : [];

    datalist.innerHTML = produtos.map(p => {
        if (!p.produto)
            return '';

        const preco = parseFloat(p.produto.precoVenda || 0).toFixed(2);
        const nomeProduto = p.produto.nome || 'Produto sem nome';
        const estoqueAtual = p.quantidadeAtual || 0;

        return `<option value="${nomeProduto}" data-preco="${preco}">Estoque: ${estoqueAtual}</option>`;
    }).join('');
}

async function abrirModalVenda() {
    if (typeof listarEstoque === 'function') {
        await listarEstoque();
    }

    if (typeof listarClientesBD === 'function') {
        await listarClientesBD();
    }

    if (typeof listarServico === 'function') {
        await listarServico();
    }

    try {
        const resPacotes = await fetch('../api/pacotes/listar');
        if (resPacotes.ok) {
            window.pacotesCadastrados = await resPacotes.json();
        }
    } catch (e) {
        console.error('Erro ao carregar pacotes para a venda:', e);
    }

    document.getElementById('modal-venda').classList.remove('hidden');
    document.getElementById('form-venda').reset();
    document.getElementById('venda-produto-id').value = '';
    document.getElementById('venda-cliente-id').value = '';
    itensVenda = [];
    renderItensVenda();

    mudarTipoVenda();

    const dropdown = document.getElementById('dropdown-produtos-venda');
    if (dropdown) {
        dropdown.classList.add('hidden');
    }
}

// Ajusta o rótulo/placeholder do campo de item conforme o tipo de venda escolhido
async function mudarTipoVenda() {
    const tipo = document.getElementById('venda-tipo')?.value || 'PRODUTO';
    const label = document.getElementById('venda-item-label');
    const input = document.getElementById('venda-produto');
    const inputId = document.getElementById('venda-produto-id');

    const textos = {
        PRODUTO: {label: 'Produto / Descrição', placeholder: 'Digite livremente ou selecione da lista...'},
        SERVICO: {label: 'Serviço Avulso / Descrição', placeholder: 'Digite livremente ou selecione um serviço...'},
        PACOTE: {label: 'Pacote / Descrição', placeholder: 'Digite livremente ou selecione um pacote...'}
    };

    const cfg = textos[tipo] || textos.PRODUTO;

    if (label)
        label.innerHTML = `${cfg.label} <span style="color:red">*</span>`;
    if (input)
        input.placeholder = cfg.placeholder;
    if (inputId)
        inputId.value = '';
    if (input)
        input.value = '';

    const dropdown = document.getElementById('dropdown-produtos-venda');
    if (dropdown)
        dropdown.classList.add('hidden');

    const petWrap = document.getElementById('venda-pet-wrap');
    if (petWrap)
        petWrap.style.display = (tipo === 'SERVICO' || tipo === 'PACOTE') ? 'block' : 'none';
    const quantidade = document.getElementById('venda-qtd');
    if (quantidade) {
        quantidade.disabled = tipo === 'PACOTE';
        if (tipo === 'PACOTE')
            quantidade.value = '1';
    }
    calcularTotalVenda();

    // Garante que a lista certa já esteja carregada antes do usuário digitar,
    // já que essas listas só são buscadas quando a aba de Configurações correspondente é visitada.
    if (tipo === 'PACOTE' && (!window.pacotesCadastrados || window.pacotesCadastrados.length === 0)) {
        if (typeof carregarPacotesAdmin === 'function')
            await carregarPacotesAdmin();
    } else if (tipo === 'SERVICO' && (typeof servicosCadastrados === 'undefined' || servicosCadastrados.length === 0)) {
        if (typeof carregarServicosDoBanco === 'function')
            await carregarServicosDoBanco();
    }
}

// Seta do campo: abre/fecha a lista completa de opções (sem filtrar pelo que está digitado)
function alternarListaItensVenda() {
    const dropdown = document.getElementById('dropdown-produtos-venda');
    if (!dropdown)
        return;
    if (!dropdown.classList.contains('hidden')) {
        dropdown.classList.add('hidden');
        return;
    }
    // Não foca o campo: o foco refiltraria a lista pelo texto digitado
    filtrarProdutosDropdown(true);
}

function filtrarProdutosDropdown(mostrarTodos) {
    mostrarTodos = mostrarTodos === true;
    const input = document.getElementById('venda-produto');
    const inputId = document.getElementById('venda-produto-id');
    const dropdown = document.getElementById('dropdown-produtos-venda');

    if (!input || !dropdown)
        return;

    // Limpa o ID vinculado ao catálogo sempre que o texto é editado à mão —
    // o usuário pode continuar digitando livremente sem selecionar da lista.
    if (inputId && !mostrarTodos)
        inputId.value = '';

    const filtro = mostrarTodos ? '' : input.value.toLowerCase();
    const tipo = document.getElementById('venda-tipo')?.value || 'PRODUTO';

    let itens = [];

    if (tipo === 'PRODUTO') {
        const produtosAtuais = typeof listaEstoque !== 'undefined' ? listaEstoque : [];
        itens = produtosAtuais.filter(p => p.produto).map(p => ({
            id: p.produto.id,
            nome: p.produto.nome || 'Sem nome',
            preco: parseFloat(p.produto.precoVenda || 0),
            extra: `Estoque: ${p.quantidadeAtual || 0}`,
            icone: 'fa-box'
        }));
    } else if (tipo === 'SERVICO') {
        const servicosAtuais = typeof servicosCadastrados !== 'undefined' ? servicosCadastrados : [];
        itens = servicosAtuais.map(s => ({
            id: s.id,
            nome: s.nome || 'Sem nome',
            preco: parseFloat(s.valor || 0),
            extra: 'Serviço',
            icone: 'fa-scissors'
        }));
    } else if (tipo === 'PACOTE') {
        const pacotesAtuais = window.pacotesCadastrados || [];
        itens = pacotesAtuais.map(p => ({
            id: p.id,
            nome: p.nome || 'Sem nome',
            preco: parseFloat(p.valor || 0),
            extra: 'Pacote',
            icone: 'fa-box-open'
        }));
    }

    const filtrados = itens.filter(i => i.nome.toLowerCase().includes(filtro));

    if (filtrados.length === 0) {
        dropdown.classList.add('hidden');
        return;
    }

    dropdown.innerHTML = filtrados.map(i => {
        const precoExibicao = i.preco.toFixed(2).replace('.', ',');

        return `
            <li onclick="selecionarProdutoDropdown(${i.id}, '${i.nome.replace(/'/g, "\\'")}', ${i.preco})" style="padding: 10px 15px; color: #1b1b1b; cursor: pointer; border-bottom: 1px solid #e6ddc8; transition: 0.2s; font-size: 0.9rem; display: flex; justify-content: space-between; align-items: center;" onmouseover="this.style.background='#f2ece0'; this.style.color='#a3814a';" onmouseout="this.style.background='transparent'; this.style.color='#1b1b1b';">
                <span><i class="fas ${i.icone}" style="color:#C9A96E; margin-right: 8px;"></i> ${i.nome}</span>
                <span style="display:flex; gap:12px; align-items:center; color: #1b1b1b;">
                    <span style="background: #f2ece0; border: 1px solid #e6ddc8; padding: 3px 6px; border-radius: 4px; font-size: 0.7rem; color: #6c6252;">${i.extra}</span>
                    <span style="color:#28a745; font-weight:bold; min-width: 70px; text-align:right;">R$ ${precoExibicao}</span>
                </span>
            </li>
        `;
    }).join('');

    dropdown.classList.remove('hidden');
}

function selecionarProdutoDropdown(id, nome, preco) {
    const inputId = document.getElementById('venda-produto-id');
    const inputNome = document.getElementById('venda-produto');
    const inputUnitario = document.getElementById('venda-valor-unit');
    const dropdown = document.getElementById('dropdown-produtos-venda');

    // Preenche os campos
    if (inputId)
        inputId.value = id;
    if (inputNome)
        inputNome.value = nome;
    if (inputUnitario)
        inputUnitario.value = preco.toFixed(2);

    // Atualiza o total
    calcularTotalVenda();

    // Esconde o dropdown
    if (dropdown)
        dropdown.classList.add('hidden');
}

function calcularTotalVenda() {
    const qtd = parseFloat(document.getElementById('venda-qtd')?.value || 0);
    const unitario = parseFloat(document.getElementById('venda-valor-unit')?.value || 0);
    const totalInput = document.getElementById('venda-total');

    if (totalInput) {
        const total = qtd * unitario;
        totalInput.value = total.toFixed(2);
    }
}

document.addEventListener('click', function (e) {
    const input = document.getElementById('venda-produto');
    const dropdown = document.getElementById('dropdown-produtos-venda');
    const seta = document.getElementById('venda-item-seta');
    if (input && dropdown && e.target !== input && !dropdown.contains(e.target) && !(seta && seta.contains(e.target))) {
        dropdown.classList.add('hidden');
    }
});

// =====================================================================
// NOVA VENDA COM VÁRIOS ITENS
// Cada item (produto, serviço avulso ou pacote) é adicionado à lista e, ao concluir,
// todos são registrados para o mesmo cliente e a mesma forma de pagamento.
// =====================================================================
let itensVenda = [];

function formatarMoedaVenda(v) {
    return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ',');
}

function escaparHtmlVenda(texto) {
    return String(texto ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Lê o item que está nos campos da tela. Retorna {item} ou {erro}.
function lerItemVendaAtual() {
    const tipo = document.getElementById('venda-tipo')?.value || 'PRODUTO';
    const produtoId = document.getElementById('venda-produto-id')?.value || '';
    const clienteId = document.getElementById('venda-cliente-id')?.value || '';
    const descricao = document.getElementById('venda-produto')?.value.trim() || '';
    const petSelect = document.getElementById('venda-pet');
    const petId = petSelect?.value || '';
    const petNome = petId ? (petSelect.options[petSelect.selectedIndex]?.dataset.nome || '') : '';
    const quantidade = parseInt(document.getElementById('venda-qtd')?.value) || 1;
    const valorUnit = parseFloat(document.getElementById('venda-valor-unit')?.value) || 0;
    const valorTotal = parseFloat(document.getElementById('venda-total')?.value) || 0;

    if (!descricao)
        return {erro: 'Informe o produto, serviço ou pacote vendido.'};

    if (!valorTotal || valorTotal <= 0)
        return {erro: 'Informe um valor unitário válido para o item.'};

    if (tipo === 'PACOTE') {
        if (!clienteId)
            return {erro: 'Selecione um cliente cadastrado para vender o pacote.'};
        if (!produtoId)
            return {erro: 'Selecione um pacote cadastrado na lista.'};
        if (!petId)
            return {erro: 'Selecione o pet que receberá o pacote.'};
    }

    // Só valida estoque quando o item vendido é um produto de fato vinculado ao catálogo
    // (somando o que já está na lista para o mesmo produto)
    if (tipo === 'PRODUTO' && produtoId && typeof listaEstoque !== 'undefined') {
        const produtoNoEstoque = listaEstoque.find(p => p.produto && p.produto.id === parseInt(produtoId));
        const jaNaLista = itensVenda
                .filter(i => i.tipo === 'PRODUTO' && String(i.produtoId) === String(produtoId))
                .reduce((soma, i) => soma + i.quantidade, 0);
        if (produtoNoEstoque && (quantidade + jaNaLista) > produtoNoEstoque.quantidadeAtual) {
            return {erro: `⚠️ Estoque insuficiente!<br><br>Você está tentando vender ${quantidade + jaNaLista} unidades (contando a lista), mas só existem ${produtoNoEstoque.quantidadeAtual} disponíveis no estoque.`};
        }
    }

    return {item: {tipo, produtoId, descricao, quantidade, valorUnit, valorTotal, petId, petNome}};
}

function limparCamposItemVenda() {
    const set = (id, v) => {
        const el = document.getElementById(id);
        if (el)
            el.value = v;
    };
    set('venda-produto', '');
    set('venda-produto-id', '');
    set('venda-valor-unit', '');
    set('venda-total', '');
    if (!document.getElementById('venda-qtd')?.disabled)
        set('venda-qtd', '1');
    document.getElementById('dropdown-produtos-venda')?.classList.add('hidden');
}

function adicionarItemVenda() {
    const r = lerItemVendaAtual();
    if (r.erro) {
        exibirMensagem(r.erro, 'info');
        return;
    }
    itensVenda.push(r.item);
    limparCamposItemVenda();
    renderItensVenda();
    document.getElementById('venda-produto')?.focus();
}

function removerItemVenda(indice) {
    itensVenda.splice(indice, 1);
    renderItensVenda();
}

function renderItensVenda() {
    const el = document.getElementById('venda-itens-lista');
    if (!el)
        return;

    if (itensVenda.length === 0) {
        el.innerHTML = '';
        return;
    }

    const rotulo = {PRODUTO: 'Produto', SERVICO: 'Serviço', PACOTE: 'Pacote'};
    const totalGeral = itensVenda.reduce((soma, i) => soma + i.valorTotal, 0);

    el.innerHTML = `
        <div style="border:1px solid #e6ddc8; border-radius:8px; background:#fff; padding:8px 10px;">
            <div style="font-size:0.72rem; font-weight:700; color:#C9A96E; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:6px;">
                Itens da venda (${itensVenda.length})
            </div>
            ${itensVenda.map((i, idx) => `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:6px 0; border-bottom:1px solid #f0ebe0; font-size:0.82rem;">
                    <div style="min-width:0;">
                        <strong>${escaparHtmlVenda(i.descricao)}</strong>
                        <div style="color:#6c6252; font-size:0.72rem;">
                            ${rotulo[i.tipo] || i.tipo}${i.petNome ? ' · 🐾 ' + escaparHtmlVenda(i.petNome) : ''} · ${i.quantidade}x ${formatarMoedaVenda(i.valorUnit)}
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; white-space:nowrap;">
                        <span style="color:#28a745; font-weight:700;">${formatarMoedaVenda(i.valorTotal)}</span>
                        <button type="button" onclick="removerItemVenda(${idx})" title="Remover item" style="background:none; border:none; color:#dc3545; cursor:pointer;"><i class="fas fa-trash"></i></button>
                    </div>
                </div>`).join('')}
            <div style="display:flex; justify-content:space-between; padding-top:8px; font-weight:700;">
                <span>Total da venda</span><span style="color:#28a745;">${formatarMoedaVenda(totalGeral)}</span>
            </div>
        </div>`;
}

// Registra um item na API. Retorna {ok:true} ou {ok:false, erro}.
async function enviarItemVenda(item, ctx) {
    try {
        if (item.tipo === 'PACOTE') {
            const params = new URLSearchParams();
            params.append('clienteId', ctx.clienteId);
            params.append('petId', item.petId);
            params.append('pacoteId', item.produtoId);
            params.append('formaPagamento', ctx.formaPagamento);

            const response = await fetch('../api/clientes/vincular-pacote', {
                method: 'POST',
                headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                body: params
            });
            if (response.ok)
                return {ok: true};
            const erro = await response.json().catch(() => ({}));
            return {ok: false, erro: erro.erro || 'Erro ao vincular o pacote ao cliente.'};
        }

        const payload = {
            quantidade: item.quantidade,
            valorTotal: item.valorTotal,
            clienteNome: ctx.clienteNome,
            clienteId: ctx.clienteId ? parseInt(ctx.clienteId) : null,
            petNome: item.petNome,
            formaPagamento: ctx.formaPagamento,
            dataVenda: new Date().toISOString(),
            descricao: item.descricao,
            tipo: item.tipo
        };
        // Só vincula ao catálogo de produtos quando o item foi de fato selecionado da lista
        if (item.tipo === 'PRODUTO' && item.produtoId) {
            payload.produto = {id: parseInt(item.produtoId)};
        }

        const response = await fetch('../api/vendas', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        });
        if (response.ok)
            return {ok: true};

        const texto = await response.text();
        let detalhe = texto;
        try {
            detalhe = JSON.parse(texto).erro || '';
        } catch (e) {
            /* texto simples */
        }
        return {ok: false, erro: detalhe || 'Erro ao registrar venda.'};
    } catch (e) {
        console.error('Erro de conexão:', e);
        return {ok: false, erro: 'Falha de conexão com o servidor.'};
    }
}

async function salvarVenda(event) {
    event.preventDefault();

    // Item que está nos campos e ainda não foi "adicionado à lista" entra automaticamente
    if ((document.getElementById('venda-produto')?.value || '').trim()) {
        const r = lerItemVendaAtual();
        if (r.erro) {
            exibirMensagem(r.erro, 'info');
            return;
        }
        itensVenda.push(r.item);
        limparCamposItemVenda();
        renderItensVenda();
    }

    if (itensVenda.length === 0) {
        exibirMensagem('Adicione ao menos um item à venda.', 'info');
        return;
    }

    const ctx = {
        clienteId: document.getElementById('venda-cliente-id')?.value || '',
        clienteNome: document.getElementById('venda-cliente')?.value.trim() || 'Consumidor Final',
        formaPagamento: document.getElementById('venda-forma-pag')?.value || 'DINHEIRO'
    };

    if (itensVenda.some(i => i.tipo === 'PACOTE') && !ctx.clienteId) {
        exibirMensagem('Selecione um cliente cadastrado para vender o pacote.', 'info');
        return;
    }

    const botao = event.target.querySelector('button[type="submit"]');
    const textoBotao = botao ? botao.innerHTML : '';
    if (botao) {
        botao.disabled = true;
        botao.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registrando...';
    }

    const total = itensVenda.length;
    const falhas = [];
    let vendeuPacote = false;

    for (const item of [...itensVenda]) {
        const r = await enviarItemVenda(item, ctx);
        if (r.ok) {
            itensVenda = itensVenda.filter(i => i !== item);
            if (item.tipo === 'PACOTE')
                vendeuPacote = true;
        } else {
            falhas.push(`${escaparHtmlVenda(item.descricao)}: ${escaparHtmlVenda(r.erro)}`);
        }
    }

    if (botao) {
        botao.disabled = false;
        botao.innerHTML = textoBotao;
    }
    renderItensVenda();

    // Atualiza as telas com o que já foi registrado
    if (falhas.length < total) {
        try {
            const resp = await fetch('../api/vendas-manuais/listar');
            renderVendasManuais(await resp.json());
        } catch (error) {
            console.error('Erro ao carregar vendas', error);
        }
        if (vendeuPacote) {
            await listarClientesBD();
            if (typeof carregarVendasPacotes === 'function')
                await carregarVendasPacotes();
            if (typeof renderClientes === 'function')
                renderClientes();
        }
    }

    if (falhas.length === 0) {
        exibirMensagem(total === 1 ? 'Venda registrada com sucesso!' : `Venda registrada com sucesso! (${total} itens)`, 'success');
        fecharModalVenda();
    } else {
        const ok = total - falhas.length;
        exibirMensagem(`${ok} de ${total} item(ns) registrado(s). Não foi possível registrar:<br><br>${falhas.join('<br>')}<br><br>Os itens com erro continuam na lista.`, 'error');
    }
}

// =====================================================================
// DROPDOWN CUSTOMIZADO DE CLIENTES (TEXTO LIVRE)
// =====================================================================

function filtrarClientesDropdown() {
    const input = document.getElementById('venda-cliente');
    const dropdown = document.getElementById('dropdown-clientes-venda');

    if (!input || !dropdown)
        return;

    const filtro = input.value.toLowerCase();
    const clienteSelecionadoId = document.getElementById('venda-cliente-id');
    if (document.activeElement === input && clienteSelecionadoId && input.dataset.nomeSelecionado !== input.value) {
        clienteSelecionadoId.value = '';
        popularPetsVenda('');
    }

    const clientesAtuais = typeof listaClientes !== 'undefined' ? listaClientes : [];

    const filtrados = clientesAtuais.filter(c => c.cadastradoManualmente !== false).filter(c => {
        return c.nome && c.nome.toLowerCase().includes(filtro);
    });

    if (filtrados.length === 0) {
        dropdown.classList.add('hidden');
        return;
    }

    dropdown.innerHTML = filtrados.map(c => {
        const nome = c.nome || 'Sem nome';
        const telefone = c.telefone || 'Sem telefone';

        return `
            <li onclick="selecionarClienteDropdown(${c.id}, '${nome.replace(/'/g, "\\'")}')" style="padding: 10px 15px; color: #1b1b1b; cursor: pointer; border-bottom: 1px solid #e6ddc8; transition: 0.2s; font-size: 0.9rem; display: flex; justify-content: space-between; align-items: center;" onmouseover="this.style.background='#f2ece0'; this.style.color='#a3814a';" onmouseout="this.style.background='transparent'; this.style.color='#1b1b1b';">
                <span><i class="fas fa-user" style="color:#C9A96E; margin-right: 8px;"></i> ${nome}</span>
                <span style="background: #f2ece0; border: 1px solid #e6ddc8; padding: 3px 6px; border-radius: 4px; font-size: 0.7rem; color: #6c6252;">
                    <i class="fas fa-phone-alt" style="margin-right: 4px;"></i> ${telefone}
                </span>
            </li>
        `;
    }).join('');

    dropdown.classList.remove('hidden');
}

function selecionarClienteDropdown(id, nome) {
    const inputNome = document.getElementById('venda-cliente');
    const inputId = document.getElementById('venda-cliente-id');
    const dropdown = document.getElementById('dropdown-clientes-venda');

    if (inputNome) {
        inputNome.value = nome;
        inputNome.dataset.nomeSelecionado = nome;
    }
    if (inputId)
        inputId.value = id;

    if (dropdown) {
        dropdown.classList.add('hidden');
    }

    popularPetsVenda(nome);
}

// Preenche o seletor de Pet da venda com os pets do cliente escolhido,
// já que a venda avulsa só consegue aparecer no histórico do pet certo se soubermos qual pet é.
function popularPetsVenda(nomeCliente) {
    const select = document.getElementById('venda-pet');
    if (!select)
        return;

    const clientesAtuais = typeof listaClientes !== 'undefined' ? listaClientes : [];
    const cliente = clientesAtuais.find(c => (c.nome || '').toLowerCase() === (nomeCliente || '').toLowerCase());
    const pets = cliente?.pets || [];

    select.innerHTML = '<option value="">— Selecionar —</option>' +
            pets.map(p => `<option value="${p.id}" data-nome="${p.nome}">${p.nome}</option>`).join('');
}

// =====================================================================
// MÓDULO DE BOLETOS E LEMBRETES
// =====================================================================

function renderBoletos(listaBoletos) {
    window.boletosAtual = listaBoletos || [];
    const container = document.getElementById('lista-boletos-cards');
    if (!container)
        return;

    const hojeObj = new Date();
    hojeObj.setHours(0, 0, 0, 0);

    let boletosProcessados = window.boletosAtual.map(b => {
        let dt = b.dataVencimento || '';
        if (dt.includes('T'))
            dt = dt.split('T')[0];

        let statusReal = (b.status || 'Pendente').charAt(0).toUpperCase() + (b.status || 'Pendente').slice(1).toLowerCase();

        if (dt) {
            const partes = dt.split('-');
            const vencObj = new Date(partes[0], partes[1] - 1, partes[2]);
            vencObj.setHours(0, 0, 0, 0);
            b.vencObj = vencObj;

            // Inteligência de Vencimento
            if (statusReal !== 'Pago' && statusReal !== 'Concluido') {
                if (vencObj < hojeObj)
                    statusReal = 'Atrasado';
                else if (vencObj.getTime() === hojeObj.getTime())
                    statusReal = 'Vence Hoje';
            }
        }

        b.statusCalculado = statusReal;
        b.dataLimpa = dt;
        return b;
    });

    const filtroStatus = document.getElementById('filtro-status-boleto')?.value;
    const filtroMes = document.getElementById('filtro-mes-boleto')?.value;

    if (filtroStatus)
        boletosProcessados = boletosProcessados.filter(b =>
            b.statusCalculado === filtroStatus ||
            (filtroStatus === 'Pendente' && b.statusCalculado === 'Vence Hoje')
        );
    if (filtroMes)
        boletosProcessados = boletosProcessados.filter(b => b.dataLimpa.startsWith(filtroMes));

    // Ordenação: Atrasados e próximos primeiro, Pagos por último
    boletosProcessados.sort((a, b) => {
        if (a.statusCalculado === 'Pago' && b.statusCalculado !== 'Pago')
            return 1;
        if (a.statusCalculado !== 'Pago' && b.statusCalculado === 'Pago')
            return -1;
        if (a.vencObj && b.vencObj)
            return a.vencObj - b.vencObj;
        return 0;
    });

    if (boletosProcessados.length === 0) {
        container.innerHTML = `<div class="empty-state"><i class="fas fa-barcode" style="font-size: 2.5rem; color: #d9c9a3; margin-bottom: 15px;"></i><p style="color: #6c6252;">Nenhum boleto encontrado.</p></div>`;
        return;
    }

    function corDoStatus(status) {
        if (status === 'Pago')
            return {cor: '#28a745', bg: 'rgba(40, 167, 69, 0.15)'};
        if (status === 'Atrasado')
            return {cor: '#dc3545', bg: 'rgba(220, 53, 69, 0.15)'};
        if (status === 'Vence Hoje')
            return {cor: '#ffc107', bg: 'rgba(255, 193, 7, 0.15)'};
        return {cor: '#fd7e14', bg: 'rgba(253, 126, 20, 0.15)'};
    }

    function renderBoletoRow(b, compacto) {
        const {cor, bg} = corDoStatus(b.statusCalculado);
        let valorFloat = parseFloat(String(b.valor || 0).replace(',', '.'));
        const valorFmt = parseFloat(valorFloat).toFixed(2).replace('.', ',');
        const dataStr = b.dataLimpa ? b.dataLimpa.split('-').reverse().join('/') : '--/--/----';
        const descExibida = b.totalParcelas ? `Parcela ${b.parcela}/${b.totalParcelas}` : (b.descricao || 'Boleto/Conta');

        return `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: ${compacto ? '12px 16px' : '16px'}; background: ${compacto ? '#ffffff' : '#f2ece0'}; border: 1px solid #e6ddc8; border-left: 4px solid ${cor}; border-radius: 8px; margin-bottom: ${compacto ? '8px' : '12px'};">
            <div style="display: flex; flex-direction: column; gap: 6px; flex: 1;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="color: #1b1b1b; font-weight: bold; font-size: ${compacto ? '0.9rem' : '1.05rem'};"><i class="fas fa-file-invoice" style="color: ${cor};"></i> ${descExibida}</span>
                    <span style="font-size: 0.70rem; background: ${bg}; color: ${cor}; border: 1px solid ${cor}; padding: 2px 8px; border-radius: 4px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px;">${b.statusCalculado}</span>
                </div>
                <div style="color: #6c6252; font-size: 0.85rem; display: flex; gap: 15px; align-items: center; margin-top: 4px;">
                    <span style="${b.statusCalculado === 'Atrasado' ? 'color: #dc3545; font-weight: bold;' : ''}"><i class="far fa-calendar-times"></i> Vencimento: ${dataStr}</span>
                    ${b.linhaDigitavel ? `<span style="font-family: monospace; letter-spacing: 1px;"><i class="fas fa-barcode"></i> ${b.linhaDigitavel}</span>` : ''}
                </div>
            </div>
            <div style="text-align: right; min-width: 120px;">
                <span style="color: #1b1b1b; font-weight: 800; font-size: ${compacto ? '1rem' : '1.2rem'}; display: block; margin-bottom: 8px;">R$ ${valorFmt}</span>
                ${b.statusCalculado !== 'Pago' ? `<button onclick="baixarBoleto(${b.id}, this)" class="btn-primary" style="background: #28a745; border: none; padding: 6px 12px; font-size: 0.8rem;"><i class="fas fa-check"></i> Dar Baixa</button>` : ''}
                <button onclick="excluirBoleto(${b.id})" class="btn-danger" style="background: #dc3545; color: white; border: none; padding: 6px 12px; font-size: 0.8rem; cursor: pointer; border-radius: 4px;" title="Excluir Boleto">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>`;
    }

    // Agrupa parcelas da mesma recorrência (mesmo grupoRecorrencia) num único cartão expansível.
    // Boletos avulsos (sem grupoRecorrencia) continuam aparecendo individualmente, como antes.
    const grupos = new Map();
    const avulsos = [];

    boletosProcessados.forEach(b => {
        if (b.grupoRecorrencia) {
            if (!grupos.has(b.grupoRecorrencia))
                grupos.set(b.grupoRecorrencia, []);
            grupos.get(b.grupoRecorrencia).push(b);
        } else {
            avulsos.push(b);
        }
    });

    const unidades = [...avulsos.map(b => ({tipo: 'avulso', item: b, ordem: b.vencObj})), ...[...grupos.values()].map(itens => {
        itens.sort((a, b) => (a.parcela || 0) - (b.parcela || 0));
        const pendentes = itens.filter(i => i.statusCalculado !== 'Pago');
        const referencia = pendentes.length ? pendentes.reduce((min, i) => (i.vencObj < min.vencObj ? i : min), pendentes[0]) : itens[itens.length - 1];
        return {tipo: 'grupo', itens, referencia, ordem: referencia.vencObj};
    })];

    unidades.sort((a, b) => {
        const statusA = a.tipo === 'grupo' ? a.referencia.statusCalculado : a.item.statusCalculado;
        const statusB = b.tipo === 'grupo' ? b.referencia.statusCalculado : b.item.statusCalculado;
        if (statusA === 'Pago' && statusB !== 'Pago')
            return 1;
        if (statusA !== 'Pago' && statusB === 'Pago')
            return -1;
        if (a.ordem && b.ordem)
            return a.ordem - b.ordem;
        return 0;
    });

    container.innerHTML = unidades.map(u => {
        if (u.tipo === 'avulso') {
            return renderBoletoRow(u.item, false);
        }

        const itens = u.itens;
        const ref = u.referencia;
        const {cor, bg} = corDoStatus(ref.statusCalculado);
        const pagos = itens.filter(i => i.statusCalculado === 'Pago').length;
        const descBase = (itens[0].descricao || 'Boleto/Conta').replace(/\s*\(\d+\/\d+\)\s*$/, '');
        const dataRefStr = ref.dataLimpa ? ref.dataLimpa.split('-').reverse().join('/') : '--/--/----';
        const grupoId = 'grupo-boleto-' + itens[0].grupoRecorrencia.replace(/[^a-zA-Z0-9]/g, '');

        return `
        <div style="background: #f2ece0; border: 1px solid #e6ddc8; border-left: 4px solid ${cor}; border-radius: 8px; margin-bottom: 12px; overflow: hidden;">
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 16px; cursor: pointer;" onclick="document.getElementById('${grupoId}').classList.toggle('hidden'); this.querySelector('.chevron-grupo-boleto').classList.toggle('fa-chevron-down'); this.querySelector('.chevron-grupo-boleto').classList.toggle('fa-chevron-up');">
                <div style="display: flex; flex-direction: column; gap: 6px; flex: 1;">
                    <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                        <span style="color: #1b1b1b; font-weight: bold; font-size: 1.05rem;"><i class="fas fa-sync-alt" style="color: ${cor};"></i> ${descBase}</span>
                        <span style="font-size: 0.70rem; background: ${bg}; color: ${cor}; border: 1px solid ${cor}; padding: 2px 8px; border-radius: 4px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px;">${pagos === itens.length ? 'Quitado' : ref.statusCalculado}</span>
                        <span style="font-size: 0.70rem; color: #6c6252; border: 1px dashed #e6ddc8; padding: 2px 8px; border-radius: 4px;">${pagos}/${itens.length} pagas</span>
                    </div>
                    <div style="color: #6c6252; font-size: 0.85rem; display: flex; gap: 15px; align-items: center; margin-top: 4px;">
                        <span style="${ref.statusCalculado === 'Atrasado' ? 'color: #dc3545; font-weight: bold;' : ''}"><i class="far fa-calendar-times"></i> ${pagos === itens.length ? 'Última parcela' : 'Próximo vencimento'}: ${dataRefStr}</span>
                    </div>
                </div>
                <div style="text-align: right; min-width: 40px;">
                    <i class="fas fa-chevron-down chevron-grupo-boleto" style="color: #6c6252; font-size: 1rem;"></i>
                </div>
            </div>
            <div id="${grupoId}" class="hidden" style="padding: 0 16px 16px 16px; border-top: 1px solid #e6ddc8;">
                <div style="padding-top: 12px;">
                    ${itens.map(b => renderBoletoRow(b, true)).join('')}
                </div>
            </div>
        </div>`;
    }).join('');
}

function abrirModalBoleto() {
    document.getElementById('form-boleto').reset();
    document.getElementById('bol-recorrente-opcoes').classList.add('hidden');
    document.getElementById('modal-boleto').classList.remove('hidden');
}

function fecharModalBoleto() {
    document.getElementById('modal-boleto').classList.add('hidden');
}

function alternarBoletoRecorrente() {
    const checkbox = document.getElementById('bol-recorrente');
    document.getElementById('bol-recorrente-opcoes').classList.toggle('hidden', !checkbox.checked);
}

async function salvarBoleto(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-salvar-boleto');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
    btn.disabled = true;

    try {
        const formData = new FormData(document.getElementById('form-boleto'));
        const params = new URLSearchParams(formData);

        // Formata o valor removendo pontos e ajustando a vírgula para o Java
        let valorBruto = params.get('valor') || '0';
        valorBruto = valorBruto.replace(/\./g, '').replace(',', '.');
        params.set('valor', valorBruto);

        const resposta = await fetch('../api/boletos/cadastrar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            const dados = await resposta.json();
            fecharModalBoleto();
            exibirMensagem(dados.mensagem || 'Boleto cadastrado com sucesso!', 'success');
            if (typeof navigateTo === 'function')
                navigateTo('boletos'); // Atualiza a tela
        } else {
            throw new Error("Erro ao salvar o boleto.");
        }
    } catch (error) {
        console.error(error);
        exibirMensagem('Erro ao salvar Boleto.', 'error');
    } finally {
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

async function baixarBoleto(id, btn) {
    if (!(await exibirConfirmacao('Confirmar o pagamento deste boleto?', {
        titulo: 'Baixar Boleto',
        icone: 'fa-check-circle',
        textoConfirmar: 'Confirmar Pago',
        corConfirmar: '#28a745'
    })))
        return;

    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processando...';
    btn.disabled = true;

    try {
        const params = new URLSearchParams();
        params.append('id', id);
        params.append('status', 'Pago');

        const resposta = await fetch('../api/boletos/atualizar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            btn.parentElement.parentElement.style.borderLeftColor = '#28a745';
            btn.outerHTML = `<span style="color:#28a745; font-size:0.8rem; font-weight:bold;"><i class="fas fa-check-double"></i> PAGO</span>`;
            if (typeof navigateTo === 'function')
                setTimeout(() => navigateTo('boletos'), 1000);
        } else {
            throw new Error("Erro ao dar baixa no servidor.");
        }
    } catch (e) {
        console.error(e);
        exibirMensagem('Erro ao atualizar lista de boleto.', 'error');
        btn.innerHTML = '<i class="fas fa-check"></i> Dar Baixa';
        btn.disabled = false;
    }
}

async function excluirBoleto(id) {
    if (!(await exibirConfirmacao('Tem certeza que deseja excluir este boleto? Esta ação não pode ser desfeita.', {
        titulo: 'Excluir Boleto',
        icone: 'fa-trash-alt',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    })))
        return;

    try {
        const resp = await fetch(`../api/boletos/excluir?id=${id}`, {method: 'DELETE'});
        if (resp.ok) {
            exibirMensagem("Boleto excluído com sucesso!", 'success');
            
            try {
                const response = await fetch('../api/boletos/listar');
                const boletosDoBanco = await response.json();
                renderBoletos(boletosDoBanco);
            } catch (error) {
                console.error("Erro ao carregar boletos", error);
                renderBoletos([]);
            }
        } else {
            exibirMensagem("Erro ao excluir o boleto.", 'error');
        }
    } catch (err) {
        console.error("Erro na requisição:", err);
    }
}
