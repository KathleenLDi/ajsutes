let clienteSendoEditado = null;
let petIdEdicao = null;
let listaClientes = [];

async function carregarClientesDoBanco() {
    try {
        const resposta = await fetch('../api/clientes/listar');
        if (!resposta.ok) {
            const detalhe = await resposta.text();
            throw new Error(detalhe || "Erro ao carregar clientes");
        }

        listaClientes = await resposta.json();

        const resPacotes = await fetch('../api/pacotes/listar');
        if (resPacotes.ok) {
            window.pacotesCadastrados = await resPacotes.json();
        } else {
            window.pacotesCadastrados = [];
        }

        if (typeof renderClientes === 'function') {
            renderClientes();
        }
        // Sem isto, "Pets & Histórico" ficava com os dados antigos até o usuário trocar de
        // sub-aba manualmente — um cliente/pet novo aparecia em "Clientes Cadastrados" mas
        // sumia daqui até uma troca de aba forçar o re-render.
        if (typeof renderPetsHistorico === 'function') {
            renderPetsHistorico();
        }
    } catch (erro) {
        console.error(erro);
        // Sem isto, uma falha aqui deixava a lista antiga na tela sem nenhum aviso —
        // parecendo que o cadastro/exclusão "não funcionou", quando na verdade só a
        // atualização da lista falhou.
        if (typeof exibirMensagem === 'function') {
            exibirMensagem('Não foi possível atualizar a lista de clientes: ' + erro.message, 'error');
        }
    }
}

async function listarClientesBD() {
    try {
        const resClientes = await fetch('../api/clientes/listar');
        if (resClientes.ok) {
            listaClientes = await resClientes.json();
        }

        const resPacotes = await fetch('../api/pacotes/listar');
        if (resPacotes.ok) {
            window.pacotesCadastrados = await resPacotes.json();
        } else {
            window.pacotesCadastrados = [];
        }
    } catch (erro) {
        console.error("Falha ao buscar Clientes/Pacotes para a agenda:", erro);
    }
}

// ---- Busca de clientes/pets: nome completo, telefone, CPF ou nome do pet ----
function normalizarBusca(texto) {
    return String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function somenteDigitosBusca(texto) {
    return String(texto || '').replace(/\D/g, '');
}

// true se o cliente (ou algum pet dele) combina com o termo digitado.
// Telefone e CPF são comparados só pelos números, então "61 99682" ou "123.456" funcionam.
function clienteCorrespondeBusca(c, termo) {
    const t = normalizarBusca(termo);
    if (!t)
        return true;

    const textoNomes = normalizarBusca([c.nome, ...(c.pets || []).map(p => p.nome)].join(' '));
    if (textoNomes.includes(t))
        return true;

    // Telefone/CPF: só compara números quando o termo não tem letras (ex.: "teste 2" não vira busca por número)
    const digitos = /^[\d\s().+-]+$/.test(String(termo).trim()) ? somenteDigitosBusca(termo) : '';
    if (digitos) {
        const cpf = c.cpf || c.usuario?.cpf || '';
        return somenteDigitosBusca(c.telefone).includes(digitos) || somenteDigitosBusca(cpf).includes(digitos);
    }
    return false;
}

function renderClientes() {
    const busca = document.getElementById('busca-clientes')?.value || '';

    // "Clientes Cadastrados" mostra só quem foi cadastrado manualmente pela equipe (+ Novo Cliente).
    // Clientes criados automaticamente por um agendamento vindo do site não entram aqui.
    const lista = listaClientes.filter(c => c.cadastradoManualmente !== false).filter(c => clienteCorrespondeBusca(c, busca));

   const cadastrados = lista;

    const elCad = document.getElementById('lista-clientes-cadastrados');
    const elNao = document.getElementById('lista-clientes-nao-cadastrados');

    // Se nenhum dos dois containers da nova estrutura existir, aí sim saímos
    if (!elCad && !elNao)
        return;

    const aplicarEstiloGrid = (el) => {
        el.style.display = 'grid';
        el.style.gridTemplateColumns = 'repeat(auto-fill, minmax(270px, 1fr))';
        el.style.gap = '14px';
        el.style.alignItems = 'stretch';
    };

    const gerarCard = (c) => {
        const btnVenderPacote = `<button onclick="event.stopPropagation(); abrirModalVenderPacote(${c.id}, '${c.nome}')" style="grid-column: 1 / -1; background: rgba(40,167,69,0.12); color: #1e7e34; border: 1px solid rgba(40,167,69,0.35); padding: 7px 11px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer; transition: 0.2s;" onmouseover="this.style.background='#28a745';this.style.color='#fff'" onmouseout="this.style.background='rgba(40,167,69,0.12)';this.style.color='#1e7e34'"><i class="fas fa-box-open"></i> Vender Pacote</button>`;

        const nomesDosPets = (c.pets && c.pets.length > 0)
                ? c.pets.map((p, index) => {
                    let htmlPet = `
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #1b1b1b; font-size: 0.88rem;">${p.nome}</span>
                <div style="display: flex; gap: 2px;">
                    <button onclick="event.stopPropagation(); preencherModalPet(${c.id}, ${p.id})"
                            style="background: none; border: none; color: #17a2b8; cursor: pointer; padding: 2px 5px; font-size: 0.75rem;" title="Editar Pet">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="event.stopPropagation(); excluirPetDoCard(${p.id}, '${(p.nome || '').replace(/'/g, "\\'")}')"
                            style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 2px 5px; font-size: 0.75rem;" title="Excluir Pet">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>`;
                    if (p.obs && p.obs.trim() !== "") {
                        htmlPet += `<div style="font-size: 0.75rem; color: #6c6252; margin-top: 3px; border-left: 2px solid #C9A96E; padding-left: 7px;"><em>${p.obs}</em></div>`;
                    }
                    const isUltimo = index === c.pets.length - 1;
                    const borda = isUltimo ? '' : 'border-bottom: 1px dashed #e6ddc8; padding-bottom: 6px; margin-bottom: 6px;';
                    return `<div style="${borda}">${htmlPet}</div>`;
                }).join('')
                : '<div style="color: #6c6252; font-style: italic; font-size: 0.85rem;">Nenhum pet cadastrado.</div>';

        const telefoneFormatado = c.telefone || 'Sem telefone';
        const linkWhats = c.telefone
                ? `<a href="https://wa.me/55${cleanTel(c.telefone)}" target="_blank" onclick="event.stopPropagation()" style="color:#25d366; text-decoration: none; font-weight: 500; transition: opacity 0.2s; font-size: 0.85rem;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'"><i class="fab fa-whatsapp"></i> ${telefoneFormatado}</a>`
                : `<span style="color: #6c6252; font-size: 0.85rem;"><i class="fas fa-phone-slash"></i> Sem telefone</span>`;

        let blocoDestaqueHtml = `<div style="font-size: 0.8rem; color: #6c6252; padding: 8px 10px; background: #ffffff; border: 1px dashed #e6ddc8; border-radius: 6px;">
    <i class="fas fa-box" style="color:#6c6252; margin-right: 5px;"></i>
    Sem pacote ativo
</div>`;

        // O card mostra apenas pacotes em andamento; os concluídos aparecem somente no PDF geral.
        const pacotesEmAndamento = (c.pacotes || []).filter(pacoteEstaAberto);
        if (pacotesEmAndamento.length > 0) {
            blocoDestaqueHtml = pacotesEmAndamento.map(pac => {
                const pendServ = pac.sessoesRestantes || 0;
                const totalServ = pac.sessoesTotais || 0;
                const usadoServ = totalServ - pendServ;
                const pct = totalServ > 0 ? Math.round((usadoServ / totalServ) * 100) : 0;

                return `
        <div style="background: #ffffff; border: 1px solid #e6ddc8; border-radius: 6px; padding: 9px 11px; margin-bottom: 8px;">
            <div style="font-size: 0.8rem; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                <span style="font-weight: 600; color: #3a3226;">
                    <i class="fas fa-box-open" style="color: #C9A96E; margin-right: 4px;"></i>
                    ${pac.pacoteNome || pac.servicoNome || 'Pacote'}${pac.petNome ? ` <span style="color:#6c6252; font-weight:normal;">(🐾 ${pac.petNome})</span>` : ''}
                </span>
                <span style="display:flex; align-items:center; gap: 6px; flex-shrink: 0;">
                    <span style="font-weight:bold; background: ${pendServ > 0 ? 'rgba(201,169,110,0.15)' : 'rgba(40,167,69,0.15)'}; color: ${pendServ > 0 ? '#C9A96E' : '#4ade80'}; padding: 2px 8px; border-radius: 12px; font-size: 0.7rem;">
                        ${pendServ > 0 ? pendServ + ' restantes' : '<i class="fas fa-check"></i> Concluído'}
                    </span>
                    <button onclick="event.stopPropagation(); excluirPacoteCliente(${pac.idVenda}, '${(pac.pacoteNome || 'Pacote').replace(/'/g, "\\'")}')" style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 2px 4px; font-size: 0.8rem;" title="Excluir Pacote">
                        <i class="fas fa-trash"></i>
                    </button>
                </span>
            </div>

            <div style="width: 100%; background-color: #e6ddc8; border-radius: 10px; height: 6px; margin-bottom: 5px; overflow: hidden;">
                <div style="width: ${pct}%; background-color: ${pct === 100 ? '#28a745' : '#C9A96E'}; height: 100%; border-radius: 10px; transition: width 0.5s ease;"></div>
            </div>

            <div style="font-size: 0.7rem; color: #6c6252; display: flex; justify-content: space-between;">
                <span>${usadoServ} de ${totalServ} utilizados</span>
                ${pac.validade ? `<span style="color: #e05263;"><i class="far fa-calendar-times"></i> Vence: ${fd(pac.validade)}</span>` : ''}
            </div>
        </div>`;
            }).join('');
        }

        const servicosAvulsosCliente = coletarServicosAvulsosCliente(c.nome, c.id);
        const servicosHtml = servicosAvulsosCliente.length > 0
                ? servicosAvulsosCliente.map(s => {
                    const dataFmt = typeof fd === 'function' ? fd(s.data) : (s.data || '').split('-').reverse().join('/');
                    const horaFmt = s.hora ? s.hora.substring(0, 5) : '';
                    const btnExcluir = s.vendaId
                            ? `<button onclick="event.stopPropagation(); excluirVendaAvulsaCliente(${s.vendaId}, '${(s.servico || '').replace(/'/g, "\\'")}')" style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 2px 4px; font-size: 0.75rem;" title="Excluir Serviço"><i class="fas fa-trash"></i></button>`
                            : `<button onclick="event.stopPropagation(); excluirAgendamentoAvulsoCliente(${s.agendamentoId}, '${(s.servico || '').replace(/'/g, "\\'")}')" style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 2px 4px; font-size: 0.75rem;" title="Excluir Serviço"><i class="fas fa-trash"></i></button>`;
                    return `
        <div style="background: #ffffff; border: 1px solid #e6ddc8; border-radius: 6px; padding: 6px 10px; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
            <div style="min-width: 0;">
                <span style="color: #1b1b1b; font-weight: 600; font-size: 0.82rem;">${s.servico}</span>
                <div style="font-size: 0.68rem; color: #6c6252;">🐾 ${s.pet} · ${dataFmt}${horaFmt ? ' às ' + horaFmt : ''}</div>
            </div>
            <span style="display:flex; align-items:center; gap: 4px; flex-shrink: 0;">
                <span style="color: #C9A96E; font-weight: 700; font-size: 0.82rem;">R$ ${Number(s.valor || 0).toFixed(2).replace('.', ',')}</span>
                ${btnExcluir}
            </span>
        </div>`;
                }).join('')
                : '<div style="color: #6c6252; font-style: italic; font-size: 0.85rem; padding: 4px 0;">Nenhum serviço avulso registrado.</div>';

        return `
<div class="cliente-card cartao-expansivel" style="border: none; border-top: 3px solid #C9A96E; padding: 14px 16px; border-radius: 8px; background: #f2ece0; box-shadow: 0 3px 8px rgba(0,0,0,0.08); transition: all 0.3s ease; position: relative; display: flex; flex-direction: column; height: 100%;">
            <div class="ac-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid #e6ddc8;">
                <div style="display:flex; align-items:baseline; gap:10px; min-width:0; flex-wrap:wrap;">
                    <h3 style="margin: 0; color: #1b1b1b; font-size: 1.02rem; font-weight: 700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${c.nome}
                    </h3>
                    ${linkWhats}
                </div>
            </div>

            <div style="background: #ffffff; border: 1px solid #e6ddc8; padding: 8px 10px; border-radius: 6px; margin-bottom: 8px;">
                <div style="margin-bottom: 6px; font-weight: 700; color: #C9A96E; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em;">
                    <i class="fas fa-paw" style="margin-right: 4px;"></i> Pets do Cliente
                </div>
                <div class="scroll-interno" style="max-height: 70px; overflow-y: auto; padding-right: 4px;">
                    ${nomesDosPets}
                </div>
            </div>

            <div class="scroll-interno" style="max-height: 110px; overflow-y: auto; padding-right: 4px; margin-bottom: 8px;">
                ${blocoDestaqueHtml}
            </div>

            <div style="background: #ffffff; border: 1px solid #e6ddc8; padding: 8px 10px; border-radius: 6px; margin-bottom: 8px;">
                <div style="margin-bottom: 6px; font-weight: 700; color: #C9A96E; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em;display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <span><i class="fas fa-scissors" style="margin-right: 4px;"></i> Serviços Avulsos</span>
                    ${servicosAvulsosCliente.length ? `<button type="button" onclick="event.stopPropagation();limparServicosAvulsosCliente(${c.id}, '${(c.nome || '').replace(/'/g, "\\'")}')" style="background:none;border:none;color:#dc3545;cursor:pointer;font-size:.68rem;text-transform:none"><i class="fas fa-eraser"></i> Limpar</button>` : ''}
                </div>
                <div class="scroll-interno" style="max-height: 90px; overflow-y: auto; padding-right: 4px;">
                    ${servicosHtml}
                </div>
            </div>

           <div style="margin-top: auto; border-top: 1px solid #e6ddc8; padding-top: 10px;">
    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-bottom: 8px;">

    <button type="button" onclick="event.preventDefault(); event.stopPropagation(); editarClienteDoCard(${c.id});"
            style="background: #C9A96E; color: #1b1b1b; border: none; padding: 7px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer;">
        <i class="fas fa-pen"></i> Editar
    </button>

    <button type="button" onclick="event.preventDefault(); event.stopPropagation(); gerarPdfCliente(${c.id});"
            style="background: #ffffff; color: #6c6252; border: 1px solid #e6ddc8; padding: 7px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer;">
        <i class="fas fa-file-pdf"></i> PDF
    </button>

    <button type="button" onclick="event.preventDefault(); event.stopPropagation(); excluirCliente(${c.id});"
            style="background: rgba(220,53,69,0.1); color: #b02a37; border: 1px solid rgba(220,53,69,0.35); padding: 7px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer;">
        <i class="fas fa-trash"></i> Excluir
    </button>

    </div>
    ${btnVenderPacote}
</div>
        </div>`;
    };

    // Renderiza a aba de Cadastrados
    if (elCad) {
        if (!cadastrados.length) {
            elCad.style.display = 'block';
            elCad.innerHTML = `<div class="empty-state" style="padding: 40px; text-align: center; color: #6c6252; background: #f2ece0; border-radius: 8px; border: 1px dashed #e6ddc8;"><i class="fas fa-user-check" style="font-size: 2.5rem; color: #C9A96E; margin-bottom: 15px;"></i><p style="font-size: 1.1rem;">Nenhum cliente cadastrado.</p></div>`;
        } else {
            aplicarEstiloGrid(elCad);
            // Um erro ao montar o card de UM cliente não pode travar a lista inteira
            // com a versão antiga na tela sem nenhum aviso — por isso cada card é isolado.
            elCad.innerHTML = cadastrados.map(c => {
                try {
                    return gerarCard(c);
                } catch (erro) {
                    console.error('Erro ao montar o card do cliente', c?.nome, erro);
                    return `<div style="padding:14px; border:1px dashed #dc3545; border-radius:8px; color:#dc3545; font-size:0.85rem;">
                        Erro ao exibir o cliente "${c?.nome || '?'}". Veja o Console (F12) para detalhes.
                    </div>`;
                }
            }).join('');
        }
    }
}

function renderPetsHistorico() {
    // A busca da tela (campo 'busca-clientes') vale para as duas abas: Clientes Cadastrados e Pets & Histórico.
    const busca = document.getElementById('busca-clientes')?.value || '';
    const el = document.getElementById('lista-pets-historico');

    if (!el)
        return;

    // A fonte de verdade da aba é a lista de clientes cadastrados manualmente.
    // Assim um pet recém-cadastrado aparece mesmo sem agendamento.
    const listaHistorico = typeof historico !== 'undefined' ? historico : [];
    const listaAgenda = typeof agenda !== 'undefined' ? agenda : [];
    const clientesCadastrados = (typeof listaClientes !== 'undefined' ? listaClientes : [])
            .filter(c => c.cadastradoManualmente !== false);
    // Cada pet é identificado pelo ID (e não pelo nome): dois pets com o mesmo nome — do mesmo
    // cliente ou de clientes diferentes — continuam sendo registros separados.
    const petsMap = {};
    const petsPorNome = {};

    clientesCadastrados.forEach(c => {
        (c.pets || []).forEach(pet => {
            const key = 'id:' + pet.id;
            petsMap[key] = {
                id: pet.id,
                pet: pet.nome || 'Sem nome',
                dono: c.nome || 'Sem dono',
                clienteId: c.id,
                agendamentos: []
            };
            const chaveNome = `${(pet.nome || '').trim().toLowerCase()}-${(c.nome || '').trim().toLowerCase()}`;
            (petsPorNome[chaveNome] = petsPorNome[chaveNome] || []).push(key);
        });
    });

    // Acrescenta histórico somente aos pets pertencentes a clientes cadastrados.
    [...listaHistorico, ...listaAgenda].forEach(a => {
        const nomePet = a.pet || 'Sem nome';
        const nomeDono = a.dono || 'Sem dono';

        let key = null;
        if (a.petId != null && petsMap['id:' + a.petId]) {
            key = 'id:' + a.petId;
        } else if (a.petId == null) {
            // Registro antigo sem petId: só associa pelo nome se não houver ambiguidade
            const candidatos = petsPorNome[`${nomePet.trim().toLowerCase()}-${nomeDono.trim().toLowerCase()}`] || [];
            if (candidatos.length === 1)
                key = candidatos[0];
        }

        if (!key)
            return;

        let valorFloat = parseFloat(String(a.valor || a.preco || a.total || 0).replace(',', '.'));
        const statusReal = (a.statusPag || a.status_pagamento || a.status || '').toUpperCase();

        const isPacote = a.vendaPacote || a.pacoteNome || a.pacoteId || a.pacote ||
                (a.formaPagamento && String(a.formaPagamento).toLowerCase().includes('pacote')) ||
                (a.formaPag && String(a.formaPag).toLowerCase().includes('pacote')) ||
                (valorFloat === 0 && (statusReal === 'PAGO' || statusReal === 'CONCLUÍDO' || statusReal === 'CONCLUIDO'));

        petsMap[key].agendamentos.push({
            dataRaw: a.data || a.concluidoEm || '',
            hora: a.hora || '',
            servico: a.servico || 'Serviço',
            valor: isPacote ? 0 : valorFloat,
            isPacote: isPacote,
            sessao: a.sessaoUtilizada || a.sessao || '?',
            pacoteNome: a.pacoteNome || 'Pacote Vinculado',
            agendamentoId: a.id,
            // CAPTURA A DATA DE COMPRA DO PACOTE SALVA NO AGENDAMENTO!
            dataCompraPacote: a.dataVenda || a.dataCompra || a.dataVendaPacote || ''
        });
    });

    const listaPets = Object.values(petsMap).filter(p => {
        if (normalizarBusca(p.pet).includes(normalizarBusca(busca)))
            return true;
        // Nome do tutor, telefone ou CPF do tutor
        const tutor = clientesCadastrados.find(c => c.id === p.clienteId);
        return tutor ? clienteCorrespondeBusca({...tutor, pets: []}, busca) : false;
    });

    if (!listaPets.length) {
        el.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; padding: 40px; text-align: center; border: 1px dashed #e6ddc8; border-radius: 8px;">
                <i class="fas fa-paw" style="font-size: 2.5rem; color: #6c6252; margin-bottom: 15px;"></i>
                <p style="color: #6c6252;">Nenhum histórico de pet encontrado.</p>
            </div>`;
        return;
    }

    el.innerHTML = listaPets.map(p => {
      // Um erro ao montar o card de UM pet não pode travar a lista inteira com a
      // versão antiga na tela sem nenhum aviso — por isso cada card é isolado.
      try {
        const nomeDono = p.dono.toLowerCase();
        const nomePet = p.pet.toLowerCase();

        // Pacotes deste pet — resumo simples: nome, serviços inclusos, status (concluído/quanto resta) e excluir
        const clienteDoPet = (typeof listaClientes !== 'undefined' ? listaClientes : []).find(c => (c.nome || '').toLowerCase() === nomeDono);
        const pacotesDoPet = (clienteDoPet?.pacotes || []).filter(pac => (pac.petId != null && p.id != null ? String(pac.petId) === String(p.id) : (!pac.petNome || pac.petNome.toLowerCase() === nomePet)) && pacoteEstaAberto(pac));

        let pacotesHtml = pacotesDoPet.map(pac => {
            const pendServ = pac.sessoesRestantes || 0;
            const totalServ = pac.sessoesTotais || 0;
            const usadoServ = totalServ - pendServ;
            const nomesServicos = (pac.servicos || []).map(sv => sv.servicoNome).filter(Boolean).join(', ') || '-';

            return `
        <div style="background: #ffffff; border: 1px solid #e6ddc8; border-radius: 6px; padding: 9px 11px; margin-bottom: 8px;">
            <div style="font-size: 0.8rem; margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                <span style="font-weight: 600; color: #3a3226;">
                    <i class="fas fa-box-open" style="color: #C9A96E; margin-right: 4px;"></i>
                    ${pac.pacoteNome || 'Pacote'}
                </span>
                <span style="display:flex; align-items:center; gap: 6px; flex-shrink: 0;">
                    <span style="font-weight:bold; background: ${pendServ > 0 ? 'rgba(201,169,110,0.15)' : 'rgba(40,167,69,0.15)'}; color: ${pendServ > 0 ? '#C9A96E' : '#4ade80'}; padding: 2px 8px; border-radius: 12px; font-size: 0.7rem;">
                        ${pendServ > 0 ? pendServ + ' restantes' : '<i class="fas fa-check"></i> Concluído'}
                    </span>
                    <button onclick="event.stopPropagation(); excluirPacoteCliente(${pac.idVenda}, '${(pac.pacoteNome || 'Pacote').replace(/'/g, "\\'")}')" style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 2px 4px; font-size: 0.8rem;" title="Excluir Pacote">
                        <i class="fas fa-trash"></i>
                    </button>
                </span>
            </div>
            <div style="font-size: 0.75rem; color: #6c6252;">
                Serviços: ${nomesServicos} &nbsp;·&nbsp; ${usadoServ} de ${totalServ} utilizados
            </div>
        </div>`;
        }).join('');

        if (!pacotesHtml)
            pacotesHtml = '<div style="padding:15px; background:#f2ece0; border:1px solid #e6ddc8; border-radius:8px; text-align:center; color:#6c6252; font-size:0.85rem;"><i class="fas fa-info-circle"></i> Nenhum pacote em andamento para este pet.</div>';

        // --- FIM DA LÓGICA DE PACOTES ---

        // Pega os serviços AVULSOS (agendados) + vendas manuais de serviço avulso vinculadas a este pet,
        // e inverte a ordem (exibe do mais novo pro antigo)
        const vendasAvulsasDoPet = (typeof window.vendasAtual !== 'undefined' ? window.vendasAtual : [])
                .filter(v => v.tipo === 'SERVICO')
                .filter(v => (String(v.clienteId || '') === String(p.clienteId) || (v.cliente || '').toLowerCase() === nomeDono) && (v.pet || '').toLowerCase() === nomePet)
                .map(v => {
                    const dt = v.data || '';
                    const [dataRaw, horaRaw] = dt.includes('T') ? dt.split('T') : [dt, ''];
                    return {
                        dataRaw: dataRaw,
                        hora: horaRaw,
                        servico: v.descricao || 'Serviço Avulso',
                        valor: v.valor || 0,
                        vendaId: v.id
                    };
                });

        let avulsosPet = [...p.agendamentos.filter(a => !a.isPacote), ...vendasAvulsasDoPet].sort((a, b) => {
            const dhA = (a.dataRaw || '') + (a.hora || '');
            const dhB = (b.dataRaw || '') + (b.hora || '');
            return dhB.localeCompare(dhA);
        });

        let avulsosHtml = avulsosPet.map(a => {
            let dataLimpa = a.dataRaw || '';
            if (dataLimpa.includes('T'))
                dataLimpa = dataLimpa.split('T')[0];
            const dataExibicao = typeof fd === 'function' ? fd(dataLimpa) : dataLimpa.split('-').reverse().join('/');
            const horaExibicao = a.hora ? a.hora.substring(0, 5) : '';
            const valorFmt = parseFloat(a.valor || 0).toFixed(2).replace('.', ',');
            const btnExcluir = a.vendaId
                    ? `<button onclick="event.stopPropagation(); excluirVendaAvulsaCliente(${a.vendaId}, '${(a.servico || '').replace(/'/g, "\\'")}')" style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 2px 4px; font-size: 0.75rem;" title="Excluir Serviço"><i class="fas fa-trash"></i></button>`
                    : `<button onclick="event.stopPropagation(); excluirAgendamentoAvulsoCliente(${a.agendamentoId}, '${(a.servico || '').replace(/'/g, "\\'")}')" style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 2px 4px; font-size: 0.75rem;" title="Excluir Serviço"><i class="fas fa-trash"></i></button>`;

            return `
                <div style="background: #f2ece0; border: 1px solid #e6ddc8; border-radius: 6px; padding: 6px 10px; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                    <div style="min-width: 0;">
                        <span style="color: #1b1b1b; font-weight: 600; font-size: 0.85rem;">${a.servico}</span>
                        <div style="font-size: 0.7rem; color: #6c6252;"><i class="far fa-calendar-alt"></i> ${dataExibicao}${horaExibicao ? ` às ${horaExibicao}` : ''}</div>
                    </div>
                    <span style="display:flex; align-items:center; gap: 4px; flex-shrink: 0;">
                        <span style="color: #C9A96E; font-weight: 700; font-size: 0.85rem;">R$ ${valorFmt}</span>
                        ${btnExcluir}
                    </span>
                </div>
            `;
        }).join('');

        if (!avulsosHtml)
            avulsosHtml = '<div style="padding:15px; background:#f2ece0; border:1px solid #e6ddc8; border-radius:8px; text-align:center; color:#6c6252; font-size:0.85rem;"><i class="fas fa-info-circle"></i> Nenhum serviço avulso registrado para este pet.</div>';

        const btnPdf = `
            <button onclick="gerarRelatorioPet('${p.pet}', '${p.dono}'); event.stopPropagation();" title="Gerar Prontuário em PDF do Pet" style="background: none; border: 1px solid #e6ddc8; color: #6c6252; border-radius: 6px; padding: 5px 10px; font-size: 0.72rem; cursor: pointer; transition: 0.2s; display: flex; align-items: center; gap: 4px;" onmouseover="this.style.borderColor = '#C9A96E';this.style.color = '#C9A96E'" onmouseout="this.style.borderColor = '#e6ddc8';this.style.color = '#6c6252'">
                <i class="fas fa-file-pdf"></i> PDF
            </button>
        `;

        const btnExcluirPet = `
            <button onclick="excluirPetHistorico('${p.pet}', '${p.dono}'); event.stopPropagation();" title="Excluir Pet" style="background: none; border: 1px solid #6a2020; color: #c75a5a; border-radius: 6px; padding: 5px 10px; font-size: 0.72rem; cursor: pointer; transition: 0.2s; display: flex; align-items: center; gap: 4px;" onmouseover="this.style.background='#3a1010'" onmouseout="this.style.background='transparent'">
                <i class="fas fa-trash"></i> Excluir
            </button>
        `;

        return `
            <div class="agenda-card" style="border-top: 3px solid #C9A96E; background: #f2ece0; padding: 14px 16px; border-radius: 8px; box-shadow: 0 3px 8px rgba(0,0,0,0.08); margin-bottom: 14px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid #e6ddc8; padding-bottom: 8px;">
                    <div style="display: flex; align-items: center;">
                        <div style="background: rgba(201, 169, 110, 0.1); width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 10px; border: 1px solid rgba(201, 169, 110, 0.3); flex-shrink:0;">
                            <i class="fas fa-paw" style="color: #C9A96E; font-size: 1rem;"></i>
                        </div>
                        <div>
                            <h3 style="margin: 0; color: #1b1b1b; font-size: 1.02rem;">${p.pet}</h3>
                            <div style="color: #6c6252; font-size: 0.8rem; margin-top: 2px;">Tutor: <strong style="color:#1b1b1b;">${p.dono}</strong></div>
                        </div>
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
                        ${btnPdf}
                        ${btnExcluirPet}
                    </div>
                </div>

                <div style="background: #ffffff; border: 1px solid #e6ddc8; padding: 8px 10px; border-radius: 6px; margin-bottom: 8px;">
                    <div style="margin-bottom: 6px; font-weight: 700; color: #28a745; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; display: flex; align-items: center; gap: 6px;">
                        <i class="fas fa-boxes"></i> Histórico de Pacotes
                    </div>
                    <div class="scroll-interno" style="max-height: 100px; overflow-y: auto; padding-right: 4px;">
                        ${pacotesHtml}
                    </div>
                </div>

                <div style="background: #ffffff; border: 1px solid #e6ddc8; padding: 8px 10px; border-radius: 6px;">
                    <div style="margin-bottom: 6px; font-weight: 700; color: #C9A96E; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; display: flex; align-items: center; gap: 6px;">
                        <i class="fas fa-history"></i> Histórico de Serviços Avulsos
                    </div>
                    <div class="scroll-interno" style="max-height: 120px; overflow-y: auto; padding-right: 4px;">
                        ${avulsosHtml}
                    </div>
                </div>
            </div>
        `;
      } catch (erro) {
          console.error('Erro ao montar o card do pet', p?.pet, erro);
          return `<div style="padding:14px; border:1px dashed #dc3545; border-radius:8px; color:#dc3545; font-size:0.85rem; margin-bottom:14px;">
              Erro ao exibir o pet "${p?.pet || '?'}". Veja o Console (F12) para detalhes.
          </div>`;
      }
    }).join('');
}
// =====================================================================
// MÓDULO DE RELATÓRIOS EM PDF: PRONTUÁRIO DO PET
// =====================================================================

// Serviços avulsos (agendados concluídos, sem pacote, + vendas manuais de serviço avulso) de
// TODOS os pets deste cliente — usado no card "Serviços" de Clientes Cadastrados.
function coletarServicosAvulsosCliente(nomeCliente, clienteId) {
    const nomeClienteLower = (nomeCliente || '').toLowerCase();
    const listaHistorico = typeof historico !== 'undefined' ? historico : [];
    const listaAgenda = typeof agenda !== 'undefined' ? agenda : [];

    const avulsosAgendados = [...listaHistorico, ...listaAgenda]
            .filter(a => (a.dono || '').toLowerCase() === nomeClienteLower)
            .map(a => {
                let valorFloat = parseFloat(String(a.valor || 0).replace(',', '.'));
                const isPacote = a.vendaPacote || a.pacoteNome || a.pacoteId || a.pacote ||
                        (a.formaPagamento && String(a.formaPagamento).toLowerCase().includes('pacote')) ||
                        (a.formaPag && String(a.formaPag).toLowerCase().includes('pacote')) ||
                        (valorFloat === 0 && (a.statusPag || '').toUpperCase() === 'PAGO');
                if (isPacote)
                    return null;
                let dataLimpa = a.data || '';
                if (dataLimpa.includes('T'))
                    dataLimpa = dataLimpa.split('T')[0];
                return {pet: a.pet || '-', data: dataLimpa, hora: a.hora || '', servico: a.servico || '-', valor: valorFloat, vendaId: null, agendamentoId: a.id};
            })
            .filter(Boolean);

    const avulsosVendidos = (typeof window.vendasAtual !== 'undefined' ? window.vendasAtual : [])
            .filter(v => v.tipo === 'SERVICO' && (String(v.clienteId || '') === String(clienteId || '') || (v.cliente || '').toLowerCase() === nomeClienteLower))
            .map(v => {
                const dt = v.data || '';
                const [dataRaw, horaRaw] = dt.includes('T') ? dt.split('T') : [dt, ''];
                return {pet: v.pet || '-', data: dataRaw, hora: horaRaw, servico: v.descricao || 'Serviço Avulso', valor: v.valor || 0, vendaId: v.id};
            });

    return [...avulsosAgendados, ...avulsosVendidos].sort((a, b) =>
        ((b.data || '') + (b.hora || '')).localeCompare((a.data || '') + (a.hora || ''))
    );
}

async function excluirAgendamentoAvulsoCliente(id, descricao, pedirConfirmacao = true) {
    if (!id)
        return false;
    if (pedirConfirmacao && !(await exibirConfirmacao(`Tem certeza que deseja excluir o serviço "${descricao}"?`, {
        titulo: 'Excluir Serviço',
        icone: 'fa-trash-alt',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    })))
        return false;

    const params = new URLSearchParams();
    params.append('id', id);
    const resposta = await fetch('../api/agendamentos/excluir', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: params
    });
    if (!resposta.ok)
        throw new Error(await resposta.text());

    if (pedirConfirmacao) {
        if (typeof carregarAgendaDoBanco === 'function')
            await carregarAgendaDoBanco(true);
        renderClientes();
        renderPetsHistorico();
        exibirMensagem('Serviço excluído com sucesso.', 'success');
    }
    return true;
}

async function limparServicosAvulsosCliente(clienteId, nomeCliente) {
    const servicos = coletarServicosAvulsosCliente(nomeCliente, clienteId);
    if (!servicos.length)
        return;
    if (!(await exibirConfirmacao(`Limpar todos os ${servicos.length} serviço(s) avulso(s) de ${nomeCliente}?`, {
        titulo: 'Limpar Serviços Avulsos',
        icone: 'fa-eraser',
        textoConfirmar: 'Limpar',
        corConfirmar: '#dc3545'
    })))
        return;

    try {
        for (const servico of servicos) {
            if (servico.vendaId) {
                const params = new URLSearchParams();
                params.append('id', servico.vendaId);
                const resposta = await fetch('../api/vendas/excluir', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                    body: params
                });
                if (!resposta.ok)
                    throw new Error(await resposta.text());
            } else {
                await excluirAgendamentoAvulsoCliente(servico.agendamentoId, servico.servico, false);
            }
        }

        const respVendas = await fetch('../api/vendas-manuais/listar');
        window.vendasAtual = respVendas.ok ? await respVendas.json() : [];
        if (typeof carregarAgendaDoBanco === 'function')
            await carregarAgendaDoBanco(true);
        renderClientes();
        renderPetsHistorico();
        exibirMensagem('Serviços avulsos limpos com sucesso.', 'success');
    } catch (erro) {
        console.error('Erro ao limpar serviços avulsos:', erro);
        exibirMensagem('Não foi possível limpar todos os serviços avulsos.', 'error');
    }
}

async function excluirVendaAvulsaCliente(id, descricao) {
    if (!(await exibirConfirmacao(`Tem certeza que deseja excluir o serviço "${descricao}"?`, {
        titulo: 'Excluir Serviço',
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
            exibirMensagem('Serviço excluído com sucesso.', 'success');

            const respLista = await fetch('../api/vendas-manuais/listar');
            window.vendasAtual = await respLista.json();

            if (typeof renderClientes === 'function')
                renderClientes();
            if (typeof renderPetsHistorico === 'function')
                renderPetsHistorico();
        } else {
            const erroTexto = await resposta.text();
            console.error('Erro ao excluir serviço:', erroTexto);
            exibirMensagem('Não foi possível excluir o serviço.', 'error');
        }
    } catch (erro) {
        console.error('Erro ao excluir serviço:', erro);
        exibirMensagem('Falha de conexão ao excluir o serviço.', 'error');
    }
}

async function excluirPacoteCliente(idVenda, nomePacote) {
    if (!(await exibirConfirmacao(`Tem certeza que deseja excluir o pacote "${nomePacote}"? Essa ação não pode ser desfeita.`, {
        titulo: 'Excluir Pacote',
        icone: 'fa-box-open',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    }))) {
        return;
    }

    try {
        const params = new URLSearchParams();
        params.append('id', idVenda);

        const resposta = await fetch('../api/vendas-pacotes/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Pacote excluído com sucesso.', 'success');

            if (typeof carregarClientesDoBanco === 'function')
                await carregarClientesDoBanco();
        } else {
            const erroTexto = await resposta.text();
            console.error('Erro ao excluir pacote:', erroTexto);
            exibirMensagem('Não foi possível excluir o pacote.', 'error');
        }
    } catch (erro) {
        console.error('Erro ao excluir pacote:', erro);
        exibirMensagem('Falha de conexão ao excluir o pacote.', 'error');
    }
}

async function excluirPetDoCard(petId, nomePet) {
    if (!(await exibirConfirmacao(`Tem certeza que deseja excluir o pet ${nomePet}? Isso também remove o histórico de serviços dele.`, {
        titulo: 'Excluir Pet',
        icone: 'fa-paw',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    }))) {
        return;
    }

    try {
        const params = new URLSearchParams();
        params.append('id', petId);

        const resposta = await fetch('../api/pets/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Pet excluído com sucesso.', 'success');

            if (typeof carregarClientesDoBanco === 'function')
                await carregarClientesDoBanco();
            if (typeof carregarAgendaDoBanco === 'function')
                await carregarAgendaDoBanco(true);
            if (typeof renderPetsHistorico === 'function')
                renderPetsHistorico();
        } else {
            const erroTexto = await resposta.text();
            console.error('Erro ao excluir pet:', erroTexto);
            exibirMensagem('Não foi possível excluir o pet.', 'error');
        }
    } catch (erro) {
        console.error('Erro ao excluir pet:', erro);
        exibirMensagem('Falha de conexão ao excluir o pet.', 'error');
    }
}

async function excluirPetHistorico(nomePet, nomeDono) {
    const cliente = typeof listaClientes !== 'undefined' ? listaClientes.find(c => c.nome.toLowerCase() === nomeDono.toLowerCase()) : null;
    const pet = cliente?.pets?.find(p => p.nome.toLowerCase() === nomePet.toLowerCase());

    if (!pet) {
        exibirMensagem('Pet não encontrado para excluir.', 'error');
        return;
    }

    if (!(await exibirConfirmacao(`Tem certeza que deseja excluir o pet ${nomePet}? Isso também remove o histórico de serviços dele.`, {
        titulo: 'Excluir Pet',
        icone: 'fa-paw',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    }))) {
        return;
    }

    try {
        const params = new URLSearchParams();
        params.append('id', pet.id);

        const resposta = await fetch('../api/pets/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Pet excluído com sucesso.', 'success');

            if (typeof carregarClientesDoBanco === 'function')
                await carregarClientesDoBanco();
            if (typeof carregarAgendaDoBanco === 'function')
                await carregarAgendaDoBanco(true);
            if (typeof renderPetsHistorico === 'function')
                renderPetsHistorico();
        } else {
            const erroTexto = await resposta.text();
            console.error('Erro ao excluir pet:', erroTexto);
            exibirMensagem('Não foi possível excluir o pet.', 'error');
        }
    } catch (erro) {
        console.error('Erro ao excluir pet:', erro);
        exibirMensagem('Falha de conexão ao excluir o pet.', 'error');
    }
}

// PDF do pet: mesmo fluxo do cliente (3 opções), restrito aos dados deste pet.
function gerarRelatorioPet(nomePet, nomeDono) {
    const cliente = (typeof listaClientes !== 'undefined' ? listaClientes : [])
            .find(c => (c.nome || '').toLowerCase() === (nomeDono || '').toLowerCase());
    if (!cliente) {
        exibirMensagem('Tutor não encontrado para gerar PDF.', 'error');
        return;
    }
    gerarPdfCliente(cliente.id, nomePet);
}

// ================= FLUXO DE CRIAR ACESSO (CLIENTE) =================

function abrirModalCriarUsuario(id, nome) {
    if (typeof fecharFocoCliente === 'function')
        fecharFocoCliente();

    const cliente = listaClientes.find(c => c.id === id);

    document.getElementById('id-cliente-acesso').value = id;
    document.getElementById('nome-cliente-acesso').textContent = nome;
    document.getElementById('email-acesso').value = '';
    document.getElementById('cpf-acesso').value = '';

    document.getElementById('cep-acesso').value = cliente?.endereco?.cep || '';
    document.getElementById('numero-acesso').value = cliente?.endereco?.numero || '';
    document.getElementById('logradouro-acesso').value = cliente?.endereco?.logradouro || '';
    document.getElementById('bairro-acesso').value = cliente?.endereco?.bairro || '';
    document.getElementById('cidade-acesso').value = cliente?.endereco?.cidade || '';
    document.getElementById('uf-acesso').value = cliente?.endereco?.uf || '';

    document.getElementById('modal-acesso').classList.remove('hidden');
}

function fecharModalAcesso() {
    document.getElementById('modal-acesso').classList.add('hidden');
}

function mascaraCPF(input) {
    let v = input.value.replace(/\D/g, "");
    if (v.length > 11)
        v = v.substring(0, 11);
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    input.value = v;
}

async function salvarAcessoCliente(e) {
    e.preventDefault();

    const btn = document.getElementById('btn-gerar-acesso');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A gerar...';
    btn.disabled = true;

    const id = document.getElementById('id-cliente-acesso').value;
    const email = document.getElementById('email-acesso').value;
    const cpf = document.getElementById('cpf-acesso').value;

    const params = new URLSearchParams();
    params.append('clienteId', id);
    params.append('email', email);
    params.append('cpf', cpf);

    params.append('cep', document.getElementById('cep-acesso').value);
    params.append('logradouro', document.getElementById('logradouro-acesso').value);
    params.append('numero', document.getElementById('numero-acesso').value);
    params.append('bairro', document.getElementById('bairro-acesso').value);
    params.append('cidade', document.getElementById('cidade-acesso').value);
    params.append('uf', document.getElementById('uf-acesso').value);

    try {
        const resposta = await fetch('../api/clientes/criar-acesso', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (!resposta.ok) {
            const erroTexto = await resposta.text();
            throw new Error(erroTexto);
        }

        const dados = await resposta.json();

        fecharModalAcesso();
        carregarClientesDoBanco();

        const mensagem = `🐾 *Cantinho do Banho*\n\nOlá! O seu acesso ao nosso aplicativo foi criado com sucesso! 🎉\n\n*Seu Login:* ${email}\n*Senha temporária:* ${dados.senha}\n\nRecomendamos que altere a senha no seu primeiro acesso.\n\nBem-vindo(a) à família!`;

        if (typeof openWA === 'function') {
            openWA(dados.telefone, mensagem);
        } else {
            exibirMensagem(`Acesso criado! Senha gerada: ${dados.senha}`, 'success');
        }

    } catch (erro) {
        console.error("Erro: ", erro);
        exibirMensagem('Erro ao criar o acesso. Verifique se o Email ou CPF já existem no sistema.', 'error');
    } finally {
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

function mudarSubAbaClientes(aba) {
    const btnCadastrados = document.getElementById('btn-sub-cadastrados');
    const btnPets = document.getElementById('btn-sub-pets');

    const containerCadastrados = document.getElementById('container-clientes-cadastrados');
    const containerPets = document.getElementById('container-pets-historico');

    if (btnCadastrados) btnCadastrados.classList.remove('active');
    if (btnPets) btnPets.classList.remove('active');

    if (containerCadastrados) containerCadastrados.classList.add('hidden');
    if (containerPets) containerPets.classList.add('hidden');

    if (aba === 'pets') {
        if (btnPets) btnPets.classList.add('active');
        if (containerPets) containerPets.classList.remove('hidden');

        if (typeof renderPetsHistorico === 'function') {
            renderPetsHistorico();
        }
    } else {
        if (btnCadastrados) btnCadastrados.classList.add('active');
        if (containerCadastrados) containerCadastrados.classList.remove('hidden');
    }
}

// ================= FLUXO DE NOVO CLIENTE =================

function adicionarPetNovoCliente() {
    const listaPets = document.getElementById('lista-pets-novo-cliente');
    if (!listaPets) return;

    const totalPets = listaPets.querySelectorAll('.pet-form-novo-cliente').length + 1;

    const novoPet = document.createElement('div');
    novoPet.className = 'pet-form-novo-cliente';
    novoPet.setAttribute('data-pet-index', totalPets);
    novoPet.style.cssText = 'border: 1px dashed #d6cab4; border-radius: 8px; padding: 14px; margin-bottom: 12px; background: rgba(255,255,255,0.45);';

    novoPet.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px;">
            <h5 style="color: #1b1b1b; margin: 0; font-size: 0.85rem;">
                Pet ${totalPets}
            </h5>

            <button type="button" onclick="removerPetNovoCliente(this)" class="btn-secundario" style="padding: 5px 10px; font-size: 0.75rem;">
                <i class="fas fa-trash"></i> Remover
            </button>
        </div>

        <div class="modal-grid-3" style="margin-bottom: 12px;">
            <div class="field">
                <label class="form-label">Nome do Pet</label>
                <input type="text" class="form-ctrl pet-nome-novo-cliente" placeholder="Nome do pet">
            </div>

            <div class="field">
                <label class="form-label">Raça</label>
                <input type="text" class="form-ctrl pet-raca-novo-cliente" placeholder="Ex: Shih-tzu, Spitz, SRD...">
            </div>

            <div class="field">
                <label class="form-label">Tamanho</label>
                <select class="form-ctrl pet-tamanho-novo-cliente">
                    <option value="">Selecione</option>
                    <option value="Pequeno">Pequeno</option>
                    <option value="Médio">Médio</option>
                    <option value="Grande">Grande</option>
                </select>
            </div>
        </div>

        <div class="field">
            <label class="form-label">Observações do Pet</label>
            <textarea class="form-ctrl pet-observacoes-novo-cliente" rows="2" placeholder="Ex: medroso, bravo, alérgico, usa focinheira, cuidados especiais..."></textarea>
        </div>
    `;

    listaPets.appendChild(novoPet);
}

function removerPetNovoCliente(botao) {
    const cardPet = botao.closest('.pet-form-novo-cliente');
    if (cardPet) {
        cardPet.remove();
    }

    const listaPets = document.getElementById('lista-pets-novo-cliente');
    if (!listaPets) return;

    listaPets.querySelectorAll('.pet-form-novo-cliente').forEach((card, index) => {
        const titulo = card.querySelector('h5');
        if (titulo) titulo.textContent = `Pet ${index + 1}`;
        card.setAttribute('data-pet-index', index + 1);
    });
}

function resetarPetsNovoCliente() {
    const listaPets = document.getElementById('lista-pets-novo-cliente');
    if (!listaPets)
        return;

    const cards = Array.from(listaPets.querySelectorAll('.pet-form-novo-cliente'));
    cards.slice(1).forEach(card => card.remove());

    const primeiroCard = cards[0];
    if (!primeiroCard)
        return;

    primeiroCard.querySelectorAll('input, textarea').forEach(campo => campo.value = '');
    primeiroCard.querySelectorAll('select').forEach(campo => campo.selectedIndex = 0);
    primeiroCard.setAttribute('data-pet-index', '1');
    const titulo = primeiroCard.querySelector('h5');
    if (titulo)
        titulo.textContent = 'Pet 1';
}

function abrirModalNovoCliente() {
    if (typeof fecharFocoCliente === 'function') {
        fecharFocoCliente();
    }

    document.getElementById('nome-novo-cliente').value = '';
document.getElementById('telefone-novo-cliente').value = '';
document.getElementById('cpf-novo-cliente').value = '';

resetarPetsNovoCliente();
document.getElementById('email-novo-cliente').value = '';

    document.getElementById('cep-novo-cliente').value = '';
    document.getElementById('logradouro-novo-cliente').value = '';
    document.getElementById('numero-novo-cliente').value = '';
    document.getElementById('bairro-novo-cliente').value = '';
    document.getElementById('cidade-novo-cliente').value = '';
    document.getElementById('uf-novo-cliente').value = '';

    document.getElementById('modal-novo-cliente').classList.remove('hidden');
}

function fecharModalNovoCliente() {
    document.getElementById('modal-novo-cliente').classList.add('hidden');
}

async function salvarNovoCliente(e) {
    e.preventDefault();

    const btn = document.getElementById('btn-salvar-cliente');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A guardar...';
    btn.disabled = true;

    const nome = document.getElementById('nome-novo-cliente').value;
const telefone = document.getElementById('telefone-novo-cliente').value;
const cpf = document.getElementById('cpf-novo-cliente').value;
const email = document.getElementById('email-novo-cliente').value;

const pets = Array.from(document.querySelectorAll('.pet-form-novo-cliente')).map((card) => {
    return {
        nome: card.querySelector('.pet-nome-novo-cliente')?.value || '',
        raca: card.querySelector('.pet-raca-novo-cliente')?.value || '',
        tamanho: card.querySelector('.pet-tamanho-novo-cliente')?.value || '',
        observacoes: card.querySelector('.pet-observacoes-novo-cliente')?.value || ''
    };
}).filter(pet => pet.nome.trim() !== '');

const cep = document.getElementById('cep-novo-cliente').value;
const logradouro = document.getElementById('logradouro-novo-cliente').value;
const numero = document.getElementById('numero-novo-cliente').value;
const bairro = document.getElementById('bairro-novo-cliente').value;
const cidade = document.getElementById('cidade-novo-cliente').value;
const uf = document.getElementById('uf-novo-cliente').value;

const params = new URLSearchParams();
params.append('nome', nome);
params.append('telefone', telefone);
params.append('cpf', cpf);
params.append('email', email);
params.append('pets', JSON.stringify(pets));

params.append('cep', cep);
params.append('logradouro', logradouro);
params.append('numero', numero);
params.append('bairro', bairro);
params.append('cidade', cidade);
params.append('uf', uf);
    try {
        const resposta = await fetch('../api/clientes/cadastrar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            const dados = await resposta.json();

            fecharModalNovoCliente();
            await carregarClientesDoBanco();

           exibirMensagem('Cliente cadastrado com sucesso.', 'success');

        } else {
            const erroTexto = await resposta.text();
            throw new Error(erroTexto || 'Erro desconhecido ao salvar.');
        }
   } catch (erro) {
    console.error("Erro:", erro);
    exibirMensagem('Erro ao cadastrar cliente: ' + erro.message, 'error');
} finally {
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

async function salvarEdicaoCliente() {
    const btn = document.getElementById('btn-confirmar-edicao');
    const originalHTML = btn.innerHTML;

    const valor = id => {
        const el = document.getElementById(id);
        return el ? el.value : null;
    };

    // Pets alterados (comparados com os dados carregados); campos obrigatórios validados antes de gravar qualquer coisa.
    const petsAlterados = [];
    for (const pet of (clienteSendoEditado.pets || [])) {
        const dados = {};
        document.querySelectorAll(`.pet-edit-campo[data-pet-id="${pet.id}"]`).forEach(el => {
            dados[el.dataset.campo] = el.value.trim();
        });
        if (Object.keys(dados).length === 0)
            continue;
        const mudou = ['nome', 'tipo', 'raca', 'porte', 'obs'].some(c => (dados[c] || '') !== (pet[c] || ''));
        if (!mudou)
            continue;
        if (!dados.nome) {
            exibirMensagem(`O nome do pet ${pet.nome || ''} não pode ficar vazio.`, 'error');
            return;
        }
        petsAlterados.push({id: pet.id, ...dados});
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Gravando...';

    const params = new URLSearchParams();
    params.append('id', clienteSendoEditado.id);
    params.append('nome', valor('nome-edit'));
    params.append('telefone', valor('telefone-edit'));
    params.append('cep', valor('cep-edit'));
    params.append('logradouro', valor('logradouro-edit'));
    params.append('numero', valor('numero-edit'));
    params.append('bairro', valor('bairro-edit'));
    params.append('cidade', valor('cidade-edit'));
    params.append('uf', valor('uf-edit'));
    // Campos novos: só enviados quando existem na tela de edição
    ['complemento', 'email', 'cpf'].forEach(c => {
        const v = valor(c + '-edit');
        if (v !== null)
            params.append(c, v.trim());
    });

    try {
        const response = await fetch('../api/clientes/atualizar', {
            method: 'POST',
            body: params
        });

        if (!response.ok) {
            const erro = (await response.text()).trim();
            exibirMensagem('Erro ao salvar alterações' + (erro && erro.length < 200 ? ': ' + erro : '.'), 'error');
            return;
        }

        let falhasPet = 0;
        for (const pet of petsAlterados) {
            const r = await fetch('../api/pets/salvar', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({...pet, clienteId: clienteSendoEditado.id})
            });
            if (!r.ok)
                falhasPet++;
        }

        if (falhasPet > 0) {
            exibirMensagem(`Cliente atualizado, mas ${falhasPet} pet(s) não puderam ser salvos.`, 'error');
        } else {
            exibirMensagem('Cliente atualizado!', 'success');
        }

        fecharModalCliente();
        await carregarClientesDoBanco();
        if (typeof renderPetsHistorico === 'function')
            renderPetsHistorico();
    } catch (e) {
        console.error(e);
        exibirMensagem('Falha de conexão ao salvar alterações.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalHTML;
    }
}

function abrirModalCliente(id) {
    clienteSendoEditado = listaClientes.find(c => c.id === id);

    if (!clienteSendoEditado) {
        console.error("Cliente não encontrado na listaClientes!");
        exibirMensagem('Cliente não encontrado na lista de Clientes', 'info');
        return;
    }

    const container = document.getElementById('conteudo-modal-cliente');
    const btnEdicao = document.getElementById('btn-modo-edicao');
    const footer = document.getElementById('footer-edicao-cliente');
    const btnCadastrarPet = document.querySelector('button[onclick="abrirModalNovoPetParaCliente()"]');

    const temCadastro = true;

    // --- CONTROLE DE PERMISSÕES DOS BOTÕES DO CABEÇALHO ---
    if (footer)
        footer.classList.add('hidden');

    if (btnEdicao) {
        if (temCadastro)
            btnEdicao.classList.remove('hidden');
        else
            btnEdicao.classList.add('hidden');
    }

    if (btnCadastrarPet) {
        if (temCadastro)
            btnCadastrarPet.classList.remove('hidden');
        else
            btnCadastrarPet.classList.add('hidden');
    }

    // --- LISTA DE PETS (Editável para Cadastrados, Leitura para Sem Cadastro) ---
    let htmlPets = '';
    if (clienteSendoEditado.pets && clienteSendoEditado.pets.length > 0) {
        htmlPets = clienteSendoEditado.pets.map(p => {
            let blocoObs = '';

            if (temCadastro) {
                // Cliente CADASTRADO: Campo de digitação e botão salvar
                blocoObs = `
                <div style="margin-bottom: 10px;">
                    <textarea id="obs-pet-${p.id}" rows="2" style="width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #e6ddc8; background: #f2ece0; color: #1b1b1b;" placeholder="Observações e histórico clínico...">${p.obs || ''}</textarea>
                </div>
                <div style="text-align: right;">
                    <button onclick="salvarObsPet(${p.id}, this)" class="btn-primary" style="background: #17a2b8; border: none; font-size: 0.85rem; padding: 5px 12px; border-radius: 4px;">
                        <i class="fas fa-save"></i> Salvar Obs
                    </button>
                </div>`;
            } else {
                // Cliente SEM CADASTRO: Apenas visualização da observação
                blocoObs = `
                <div style="background: #f2ece0; padding: 10px; border-radius: 4px; border: 1px solid #e6ddc8;">
                    <span style="color: #6c6252; font-size: 0.8rem; display: block; margin-bottom: 4px;"><i class="fas fa-info-circle"></i> Observações:</span>
                    <div style="color: #1b1b1b; font-size: 0.9rem; font-style: ${p.obs ? 'normal' : 'italic'};">${p.obs || 'Nenhuma observação registrada.'}</div>
                </div>`;
            }

            return `
            <div style="background: #f2ece0; border: 1px solid #e6ddc8; padding: 15px; border-radius: 8px; margin-bottom: 12px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 10px;">
                    <strong style="color: #C9A96E; font-size: 1.1rem;"><i class="fas fa-paw"></i> ${p.nome}</strong>
                    <div style="display: flex; gap: 5px;">
                        <span class="badge" style="background: #f2ece0; color: #1b1b1b; border: 1px solid #e6ddc8;">${p.tipo || 'N/A'}</span>
                        <span class="badge" style="background: #f2ece0; color: #1b1b1b; border: 1px solid #e6ddc8;">${p.raca || 'S/R'}</span>
                        <span class="badge" style="background: #f2ece0; color: #1b1b1b; border: 1px solid #e6ddc8;">Porte ${p.porte || 'N/A'}</span>
                    </div>
                </div>
                ${blocoObs}
            </div>`;
        }).join('');
    } else {
        htmlPets = '<div style="padding: 15px; text-align: center; color: #6c6252;">Nenhum pet cadastrado.</div>';
    }

    // --- INFORMAÇÕES DE USUÁRIO (APENAS PARA CLIENTES CADASTRADOS) ---
    let htmlUsuario = '';
    if (temCadastro && clienteSendoEditado.usuario) {
        const u = clienteSendoEditado.usuario;

        let dataCriacao = 'Não informada';
        const dRaw = u.dataCriacao || u.data_criacao || clienteSendoEditado.dataCadastro;
        if (dRaw) {
            try {
                if (Array.isArray(dRaw))
                    dataCriacao = `${String(dRaw[2]).padStart(2, '0')}/${String(dRaw[1]).padStart(2, '0')}/${dRaw[0]}`;
                else {
                    const d = new Date(dRaw);
                    if (!isNaN(d.getTime()))
                        dataCriacao = d.toLocaleDateString('pt-BR');
                    else
                        dataCriacao = dRaw;
                }
            } catch (e) {
                dataCriacao = dRaw;
            }
        }

        htmlUsuario = `
        <h5 style="color: #17a2b8; border-bottom: 1px solid #e6ddc8; padding-bottom: 8px; margin-bottom: 10px; margin-top: 20px;">
            <i class="fas fa-user-shield"></i> Dados de Acesso ao App
        </h5>
        <div style="background: rgba(23, 162, 184, 0.05); border: 1px solid rgba(23, 162, 184, 0.2); padding: 15px; border-radius: 8px; margin-bottom: 20px; display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 15px;">
            <div>
                <span style="font-size: 0.75rem; color: #6c6252; display: block; text-transform: uppercase;">E-mail</span>
                <strong style="color: #1b1b1b; font-size: 0.9rem; word-break: break-all;">${u.email || 'Não informado'}</strong>
            </div>
            <div>
                <span style="font-size: 0.75rem; color: #6c6252; display: block; text-transform: uppercase;">CPF</span>
                <strong style="color: #1b1b1b; font-size: 0.9rem;">${u.cpf ? u.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : 'Não informado'}</strong>
            </div>
            <div>
                <span style="font-size: 0.75rem; color: #6c6252; display: block; text-transform: uppercase;">Membro Desde</span>
                <strong style="color: #1b1b1b; font-size: 0.9rem;">${dataCriacao}</strong>
            </div>
            <div>
                <span style="font-size: 0.75rem; color: #6c6252; display: block; text-transform: uppercase; margin-bottom: 4px;">Status</span>
                <span class="badge" style="background: ${u.ativo ? 'rgba(40,167,69,0.2)' : 'rgba(220,53,69,0.2)'}; color: ${u.ativo ? '#28a745' : '#dc3545'}; border: 1px solid ${u.ativo ? '#28a745' : '#dc3545'}; font-size: 0.75rem;">
                    ${u.ativo ? 'Ativa' : 'Bloqueada'}
                </span>
            </div>
        </div>`;
    }
    // Se NÃO tem cadastro, a variável htmlUsuario permanece vazia (''), exibindo apenas cliente e pet.

    // --- RENDERIZAÇÃO FINAL ---
    container.innerHTML = `
        <div id="view-mode">
            <div style="margin-bottom: 20px;">
                <h4 style="color: #1b1b1b; margin: 0 0 5px 0; font-size: 1.3rem;">${clienteSendoEditado.nome}</h4>
                <div style="color: #6c6252; font-size: 0.95rem;"><i class="fab fa-whatsapp" style="color: #25d366;"></i> ${clienteSendoEditado.telefone}</div>
                ${temCadastro ? `<span class="badge" style="background-color: rgba(40, 167, 69, 0.15); color: #28a745; margin-top: 8px; display: inline-block;"><i class="fas fa-check-circle"></i> Possui Login no App</span>` : ''}
            </div>

            ${htmlUsuario}

            <h5 style="color: #C9A96E; border-bottom: 1px solid #e6ddc8; padding-bottom: 8px; margin-bottom: 10px;">
                <i class="fas fa-map-marker-alt"></i> Endereço
            </h5>
            <div style="color: #1b1b1b; font-size: 0.9rem; margin-bottom: 20px; background: #f2ece0; padding: 12px; border-radius: 6px; border: 1px solid #e6ddc8;">
                ${clienteSendoEditado.endereco ? `
                    <p style="margin: 3px 0;">${clienteSendoEditado.endereco.logradouro}, ${clienteSendoEditado.endereco.numero}</p>
                    <p style="margin: 3px 0;">${clienteSendoEditado.endereco.bairro} - ${clienteSendoEditado.endereco.cidade}</p>
                ` : '<p style="color: #6c6252; font-style: italic;">Endereço não cadastrado.</p>'}
            </div>
            
            <h5 style="color: #1b1b1b; border-bottom: 1px solid #e6ddc8; padding-bottom: 8px; margin-bottom: 15px;"><i class="fas fa-dog"></i> Pets do Cliente</h5>
            ${htmlPets}
        </div>
    `;
    const modalCliente = document.getElementById('modal-detalhes-cliente');

    if (!modalCliente) {
        alert('Modal de detalhes do cliente não encontrado.');
        return;
    }

    document.body.appendChild(modalCliente);

    const footerEdicao = document.getElementById('footer-edicao-cliente');
    if (footerEdicao) {
        footerEdicao.classList.add('hidden');
    }

    modalCliente.classList.remove('hidden');
}

function alternarParaEdicao() {
    if (!clienteSendoEditado)
        return;

    const container = document.getElementById('conteudo-modal-cliente');
    const btnEdicao = document.getElementById('btn-modo-edicao');
    const footer = document.getElementById('footer-edicao-cliente');

    if (btnEdicao)
        btnEdicao.classList.add('hidden');
    if (footer)
        footer.classList.remove('hidden');

    container.innerHTML = `
        <div id="edit-mode">
            <div class="field" style="margin-bottom: 12px;">
                <label class="form-label">Nome Completo</label>
                <input type="text" id="nome-edit" class="form-ctrl" value="${clienteSendoEditado.nome}">
            </div>
            <div class="field" style="margin-bottom: 15px;">
                <label class="form-label">WhatsApp</label>
                <input type="text" id="telefone-edit" class="form-ctrl" value="${clienteSendoEditado.telefone}" oninput="mascaraTelefone(this)">
            </div>

            <div style="background: #f2ece0; padding: 15px; border-radius: 8px; border: 1px solid #e6ddc8;">
                <h4 style="color: #C9A96E; margin-top: 0; margin-bottom: 12px; font-size: 0.9rem;">Editar Endereço</h4>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px;">
                    <div class="field">
                        <label class="form-label">CEP</label>
                        <input type="text" id="cep-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.cep || ''}" onblur="buscarCEP(this.value, 'edit')">
                    </div>
                    <div class="field">
                        <label class="form-label">Número</label>
                        <input type="text" id="numero-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.numero || ''}">
                    </div>
                </div>

                <div class="field" style="margin-bottom: 10px;">
                    <label class="form-label">Rua / Logradouro</label>
                    <input type="text" id="logradouro-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.logradouro || ''}">
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div class="field">
                        <label class="form-label">Bairro</label>
                        <input type="text" id="bairro-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.bairro || ''}">
                    </div>
                    <div class="field">
                        <label class="form-label">Cidade</label>
                        <div style="display: flex; gap: 4px;">
                            <input type="text" id="cidade-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.cidade || ''}">
                            <input type="text" id="uf-edit" class="form-ctrl" style="width: 45px;" value="${clienteSendoEditado.endereco?.uf || ''}">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function cancelarEdicao() {
    if (clienteSendoEditado) {
        abrirModalCliente(clienteSendoEditado.id);
    }
}

function fecharModalCliente() {
    const modal = document.getElementById('modal-detalhes-cliente');

    if (modal) {
        modal.classList.add('hidden');
        modal.style.setProperty('display', 'none', 'important');
        delete modal.dataset.reabrirAposPet;
    }
}
async function salvarObsPet(petId, btn) {
    const obs = document.getElementById(`obs-pet-${petId}`).value;
    const originalHTML = btn.innerHTML;

    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
    btn.disabled = true;

    const params = new URLSearchParams();
    params.append('id', petId);
    params.append('obs', obs);

    try {
        const resposta = await fetch('../api/pets/atualizar-obs', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            btn.innerHTML = '<i class="fas fa-check"></i> Salvo!';
            btn.style.background = '#28a745';

            // Volta o botão ao normal após 2 segundos
            setTimeout(() => {
                btn.innerHTML = originalHTML;
                btn.style.background = '#17a2b8';
                btn.disabled = false;
            }, 2000);
        } else {
            throw new Error('Falha no servidor');
        }
    } catch (erro) {
        exibirMensagem('Erro ao salvar a observação do pet.', 'error');
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

function fecharFocoCliente() {
    // Fecha de verdade o modal dinâmico. Ele recebe display:block !important
    // quando abre, então apenas adicionar .hidden não era suficiente e acabava
    // bloqueando outros modais, como "Vender Pacote".
    const modalDetalhes = document.getElementById('modal-detalhes-cliente');
    if (modalDetalhes) {
        modalDetalhes.classList.add('hidden');
        modalDetalhes.style.setProperty('display', 'none', 'important');
        delete modalDetalhes.dataset.reabrirAposPet;
    }

    // 2. Remove qualquer classe de "foco" ou "expansão" dos cartões HTML (caso tenha CSS para isso)
    document.querySelectorAll('.cliente-card').forEach(card => {
        card.classList.remove('focado');
        card.classList.remove('expandido');
    });
}

function mascaraTelefone(input) {
    let v = input.value.replace(/\D/g, ""); // Remove tudo que não é dígito
    if (v.length > 11)
        v = v.substring(0, 11);
    v = v.replace(/^(\d{2})(\d)/g, "($1) $2");
    v = v.replace(/(\d)(\d{4})$/, "$1-$2");
    input.value = v;
}

async function buscarCEP(cep, prefixo) {
    cep = cep.replace(/\D/g, '');
    if (cep.length !== 8)
        return;

    try {
        const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const data = await response.json();

        if (!data.erro) {
            // Buscamos os elementos pelos IDs padronizados
            const elRua = document.getElementById(`logradouro-${prefixo}`);
            const elBairro = document.getElementById(`bairro-${prefixo}`);
            const elCidade = document.getElementById(`cidade-${prefixo}`);
            const elUf = document.getElementById(`uf-${prefixo}`);
            const elNum = document.getElementById(`numero-${prefixo}`);

            // Só preenche se o elemento existir na tela
            if (elRua)
                elRua.value = data.logradouro || '';
            if (elBairro)
                elBairro.value = data.bairro || '';
            if (elCidade)
                elCidade.value = data.localidade || '';
            if (elUf)
                elUf.value = data.uf || '';
            if (elNum)
                elNum.focus();
        }
    } catch (e) {
        console.error("Erro ao buscar CEP:", e);
    }
}

function abrirModalNovoPetParaCliente() {
    if (!clienteSendoEditado)
        return;

    petIdEdicao = null;
    fecharModalCliente();

    document.getElementById('form-pet').reset();
    document.getElementById('pet-cliente-id').value = clienteSendoEditado.id;

    const titulo = document.querySelector('#modal-pet h3');
    if (titulo)
        titulo.innerHTML = '<i class="fas fa-dog"></i> Novo Pet';

    document.getElementById('modal-pet').classList.remove('hidden');
}

function fecharModalPet() {
    document.getElementById('modal-pet').classList.add('hidden');
}

function abrirModalEditarPet(petId) {
    const pet = clienteSendoEditado.pets.find(p => p.id === petId);
    if (!pet)
        return;

    petIdEdicao = pet.id;

    // Preenche os campos do formulário
    document.getElementById('pet-nome').value = pet.nome;
    document.getElementById('pet-tipo').value = pet.tipo;
    document.getElementById('pet-raca').value = pet.raca;
    document.getElementById('pet-porte').value = pet.porte;
    document.getElementById('pet-obs').value = pet.obs || '';
    document.getElementById('pet-cliente-id').value = clienteSendoEditado.id;

    const titulo = document.querySelector('#modal-pet h3');
    if (titulo)
        titulo.innerHTML = '<i class="fas fa-edit"></i> Editar Pet';

    document.getElementById('modal-pet').classList.remove('hidden');
}

async function salvarPet(event) {
    event.preventDefault();

    const petData = {
        id: petIdEdicao,
        nome: document.getElementById('pet-nome').value,
        tipo: document.getElementById('pet-tipo').value,
        raca: document.getElementById('pet-raca').value,
        porte: document.getElementById('pet-porte').value,
        obs: document.getElementById('pet-obs').value,
        clienteId: document.getElementById('pet-cliente-id').value
    };

    try {
        const response = await fetch('../api/pets/salvar', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(petData)
        });

        if (response.ok) {
            exibirMensagem(petIdEdicao ? "🐾 Pet atualizado!" : "🐾 Pet cadastrado!", 'success');
            fecharModalPet();
            await carregarClientesDoBanco();
            clienteSendoEditado = null;
        } else {
            exibirMensagem('Erro ao salvar pet.', 'error');
        }
    } catch (e) {
        console.error(e);
    }
}

function preencherModalPet(clienteId, petId) {
    const cliente = listaClientes.find(c => c.id === clienteId);
    if (!cliente)
        return;

    const pet = cliente.pets.find(p => p.id === petId);
    if (!pet)
        return;

    petIdEdicao = pet.id;
    clienteIdAtual = clienteId;

    document.querySelector('#modal-pet h3').innerHTML = '<i class="fas fa-edit"></i> Editar Pet';

    document.getElementById('pet-nome').value = pet.nome;
    document.getElementById('pet-tipo').value = pet.tipo || '';
    document.getElementById('pet-raca').value = pet.raca || '';
    document.getElementById('pet-porte').value = pet.porte || 'Médio';
    document.getElementById('pet-obs').value = pet.obs || '';
    document.getElementById('pet-cliente-id').value = clienteId;

    document.getElementById('modal-pet').classList.remove('hidden');
}
function alternarServicoPacote(checkbox) {
    const container = checkbox.closest('div');
    if (!container) return;

    const dadosServico = container.querySelector('.dados-servico-pacote');
    if (!dadosServico) return;

    if (checkbox.checked) {
        dadosServico.style.display = 'block';

        const inputData = dadosServico.querySelector('.data-servico-pacote');
        if (inputData && !inputData.value) {
            const hoje = new Date();
            const ano = hoje.getFullYear();
            const mes = String(hoje.getMonth() + 1).padStart(2, '0');
            const dia = String(hoje.getDate()).padStart(2, '0');
            inputData.value = `${ano}-${mes}-${dia}`;
        }
    } else {
        dadosServico.style.display = 'none';

        const inputData = dadosServico.querySelector('.data-servico-pacote');
        if (inputData) {
            inputData.value = '';
        }
    }
}

async function salvarServicoRealizadoPacote(botao) {
    const bloco = botao.closest('.dados-servico-pacote');
    if (!bloco) return;

    const containerSessao = bloco.parentElement;
    const checkbox = containerSessao.querySelector('.check-servico-pacote');
    const inputData = bloco.querySelector('.data-servico-pacote');

    if (!checkbox || !inputData) {
        exibirMensagem('Erro ao localizar os dados da sessão do pacote.', 'error');
        return;
    }

    const petId = checkbox.dataset.petId || '';
    const pacoteId = checkbox.dataset.pacoteId || '';
    const servicoId = checkbox.dataset.servicoId || '';
    const sessao = checkbox.dataset.sessao || '';
    const dataServico = inputData.value;

    if (!dataServico) {
        exibirMensagem('Informe a data em que o serviço foi realizado.', 'info');
        return;
    }

    if (!servicoId) {
        exibirMensagem('Erro: não foi possível identificar o serviço desta sessão.', 'error');
        return;
    }

    const params = new URLSearchParams();
    params.append('petId', petId);
    params.append('pacoteId', pacoteId);
    params.append('servicoId', servicoId);
    params.append('sessao', sessao);
    params.append('dataServico', dataServico);

    const textoOriginal = botao.innerHTML;
    botao.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
    botao.disabled = true;

    try {
        const resposta = await fetch('../api/pacotes/registrar-servico', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Serviço do pacote registrado com sucesso!', 'success');

            if (typeof carregarClientesDoBanco === 'function') {
                await carregarClientesDoBanco();
            }

            if (typeof renderPetsHistorico === 'function') {
                renderPetsHistorico();
            }

            if (clienteSendoEditado && clienteSendoEditado.id != null
                    && typeof editarClienteDoCard === 'function') {
                editarClienteDoCard(clienteSendoEditado.id);
            }
        } else {
            const erroTexto = await resposta.text();
            console.error('Erro ao registrar serviço do pacote:', erroTexto);
            exibirMensagem('Não foi possível registrar o serviço do pacote.', 'error');
        }
    } catch (erro) {
        console.error('Erro ao registrar serviço do pacote:', erro);
        exibirMensagem('Erro de conexão ao registrar serviço do pacote.', 'error');
    } finally {
        botao.innerHTML = textoOriginal;
        botao.disabled = false;
    }
    }
function editarClienteDoCard(id) {
    clienteSendoEditado = listaClientes.find(c => c.id === id);

    if (!clienteSendoEditado) {
        exibirMensagem('Cliente não encontrado.', 'error');
        return;
    }

    let modalCliente = document.getElementById('modal-detalhes-cliente');

    if (!modalCliente) {
        modalCliente = document.createElement('div');
        modalCliente.id = 'modal-detalhes-cliente';
modalCliente.className = 'hidden';

        modalCliente.innerHTML = `
<div id="caixa-editar-cliente" style="background: #f2ece0; border-radius: 10px; padding: 22px; color: #1b1b1b; box-shadow: 0 10px 40px rgba(0,0,0,0.6);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; border-bottom: 1px solid #e6ddc8; padding-bottom: 12px;">
                    <h3 style="margin: 0; color: #C9A96E;">
                        <i class="fas fa-user-edit"></i> Editar Cliente
                    </h3>

                    <button type="button" onclick="fecharModalCliente()" style="background: none; border: none; color: #1b1b1b; font-size: 1.4rem; cursor: pointer;">
                        &times;
                    </button>
                </div>

                <div id="conteudo-modal-cliente"></div>

                <div id="footer-edicao-cliente" style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; border-top: 1px solid #e6ddc8; padding-top: 15px;">
                    <button type="button" onclick="fecharModalCliente()" style="background: #6c757d; color: white; border: none; padding: 9px 14px; border-radius: 6px; cursor: pointer;">
                        Cancelar
                    </button>

                    <button type="button" id="btn-confirmar-edicao" onclick="salvarEdicaoCliente()" style="background: #C9A96E; color: #111; border: none; padding: 9px 14px; border-radius: 6px; cursor: pointer; font-weight: 700;">
                        Salvar Alterações
                    </button>
                </div>
            </div>
        `;
    }
document.body.appendChild(modalCliente);

modalCliente.classList.remove('hidden');

modalCliente.style.setProperty('position', 'fixed', 'important');
modalCliente.style.setProperty('top', '0', 'important');
modalCliente.style.setProperty('left', '0', 'important');
modalCliente.style.setProperty('right', '0', 'important');
modalCliente.style.setProperty('bottom', '0', 'important');
modalCliente.style.setProperty('width', '100vw', 'important');
modalCliente.style.setProperty('height', '100vh', 'important');
modalCliente.style.setProperty('background', 'rgba(0,0,0,0.75)', 'important');
modalCliente.style.setProperty('z-index', '999999', 'important');
modalCliente.style.setProperty('display', 'block', 'important');
modalCliente.style.setProperty('padding', '0', 'important');
modalCliente.style.setProperty('margin', '0', 'important');
modalCliente.style.setProperty('overflow', 'hidden', 'important');

const caixaModal = document.getElementById('caixa-editar-cliente');

if (caixaModal) {
    caixaModal.style.setProperty('position', 'fixed', 'important');
    caixaModal.style.setProperty('top', '50%', 'important');
    caixaModal.style.setProperty('left', '50%', 'important');
    caixaModal.style.setProperty('transform', 'translate(-50%, -50%)', 'important');

caixaModal.style.setProperty('width', '600px', 'important');
    caixaModal.style.setProperty('max-width', '90vw', 'important');
    caixaModal.style.setProperty('max-height', '82vh', 'important');

    caixaModal.style.setProperty('overflow-y', 'auto', 'important');
    caixaModal.style.setProperty('margin', '0', 'important');
    caixaModal.style.setProperty('padding', '22px', 'important');
    caixaModal.style.setProperty('box-sizing', 'border-box', 'important');
    
}    const container = document.getElementById('conteudo-modal-cliente');
    if (!container) {
        alert('Conteúdo do modal de cliente não encontrado.');
        return;
    }
    const petsCliente = clienteSendoEditado.pets || [];
    const pacotesCliente = clienteSendoEditado.pacotes || [];

    const campoPet = (p, campo, rotulo) => `
                    <div class="field">
                        <label class="form-label">${rotulo}</label>
                        <input type="text" class="form-ctrl pet-edit-campo" data-pet-id="${p.id}" data-campo="${campo}" value="${(p[campo] || '').replace(/"/g, '&quot;')}">
                    </div>`;

    const petsHtmlEdicao = petsCliente.length > 0
        ? petsCliente.map(p => `
            <div style="background:#f2ece0; border:1px solid #e6ddc8; border-radius:8px; padding:12px; margin-bottom:10px;">
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
                    ${campoPet(p, 'nome', 'Nome do Pet')}
                    ${campoPet(p, 'tipo', 'Tipo')}
                    ${campoPet(p, 'raca', 'Raça')}
                    <div class="field">
                        <label class="form-label">Porte</label>
                        <select class="form-ctrl pet-edit-campo" data-pet-id="${p.id}" data-campo="porte">
                            ${['Pequeno', 'Médio', 'Grande'].map(o => `<option value="${o}" ${(p.porte || '') === o ? 'selected' : ''}>${o}</option>`).join('')}
                            ${['Pequeno', 'Médio', 'Grande'].includes(p.porte) ? '' : `<option value="${p.porte || ''}" selected>${p.porte || 'Não informado'}</option>`}
                        </select>
                    </div>
                </div>

                <div class="field" style="margin-top:10px;">
                    <label class="form-label">Observações do Pet</label>
                    <textarea class="form-ctrl pet-edit-campo" data-pet-id="${p.id}" data-campo="obs" rows="2">${p.obs || ''}</textarea>
                </div>
            </div>
        `).join('')
        : `<div style="color:#6c6252; padding:12px; border:1px dashed #e6ddc8; border-radius:8px;">Nenhum pet cadastrado.</div>`;

       const petPrincipalId = petsCliente.length > 0 ? petsCliente[0].id : '';

    const pacotesHtmlEdicao = pacotesCliente.length > 0
        ? pacotesCliente.map(pac => {
            const pacoteId = pac.idVenda || pac.id || pac.pacoteId || pac.vendaPacoteId || '';
            const nomePacote = pac.pacoteNome || pac.nome || 'Pacote';
            // Cada pacote pertence a um pet específico — usa o pet da própria venda,
            // com o primeiro pet do cliente só como fallback para registros antigos.
            const petDoPacoteId = pac.petId || petPrincipalId;
            const nomePetPacote = pac.petNome || '';
            const servicosPac = pac.servicos || [];

            // Compatibilidade: pacotes antigos (sem "servicos") ainda mostram o resumo total
            const total = Number(pac.sessoesTotais || pac.totalSessoes || pac.sessoes || 0);
            const restantes = Number(pac.sessoesRestantes || 0);

            const servicosHtml = servicosPac.map(sv => {
                const servicoId = sv.servicoId || '';
                const totalSv = Number(sv.sessoesTotais || 0);
                const restantesSv = Number(sv.sessoesRestantes || 0);
                const usadasSv = Math.max(0, totalSv - restantesSv);

                let sessoesHtml = '';
                for (let i = 1; i <= totalSv; i++) {
                    if (i <= usadasSv) {
                        sessoesHtml += `
                            <div style="display:flex; align-items:center; gap:8px; background:rgba(40,167,69,0.12); border:1px solid rgba(40,167,69,0.35); padding:9px 10px; border-radius:6px; margin-bottom:8px;">
                                <i class="fas fa-check-circle" style="color:#28a745;"></i>
                                <span style="color:#3a3226; font-size:0.86rem;">
                                    Sessão ${i} de ${sv.servicoNome || 'serviço'} já utilizada
                                </span>
                            </div>
                        `;
                    } else {
                        sessoesHtml += `
                            <div style="background:#f2ece0; border:1px dashed #e6ddc8; padding:10px; border-radius:6px; margin-bottom:8px;">
                                <label style="display:flex; align-items:center; gap:8px; color:#3a3226; cursor:pointer; font-size:0.88rem;">
                                    <input
                                        type="checkbox"
                                        class="check-servico-pacote"
                                        data-pet-id="${petDoPacoteId}"
                                        data-pacote-id="${pacoteId}"
                                        data-servico-id="${servicoId}"
                                        data-sessao="${i}"
                                        onchange="alternarServicoPacote(this)"
                                    >
                                    <span>Marcar sessão ${i} de ${sv.servicoNome || 'serviço'} como realizada</span>
                                </label>

                                <div class="dados-servico-pacote" style="display:none; margin-top:10px; margin-left:24px;">
                                    <label style="display:block; color:#6c6252; font-size:0.75rem; margin-bottom:5px;">
                                        Data do serviço realizado
                                    </label>

                                    <input
                                        type="date"
                                        class="data-servico-pacote"
                                        style="background:#f2ece0; color:#1b1b1b; border:1px solid #e6ddc8; border-radius:5px; padding:7px 8px; margin-right:8px;"
                                    >

                                    <button
                                        type="button"
                                        onclick="salvarServicoRealizadoPacote(this)"
                                        style="background:#28a745; color:white; border:none; border-radius:5px; padding:7px 11px; cursor:pointer; font-size:0.8rem; font-weight:600;"
                                    >
                                        <i class="fas fa-save"></i> Salvar
                                    </button>
                                </div>
                            </div>
                        `;
                    }
                }

                return `
                    <div style="margin-bottom:14px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <strong style="color:#3a3226; font-size:0.88rem;"><i class="fas fa-cut" style="color:#C9A96E; margin-right:5px;"></i>${sv.servicoNome || 'Serviço'}</strong>
                            <span style="color:#6c6252; font-size:0.8rem;">${restantesSv} de ${totalSv} restante(s)</span>
                        </div>
                        ${totalSv > 0 ? sessoesHtml : `<div style="color:#6c6252; font-size:0.82rem;">Sem sessões informadas.</div>`}
                    </div>
                `;
            }).join('');

            return `
                <div style="background:#f2ece0; border:1px solid #e6ddc8; border-radius:8px; padding:13px; margin-bottom:12px;">
                    <strong style="color:#C9A96E; display:block; margin-bottom:8px;">
                        <i class="fas fa-box-open"></i> ${nomePacote}${nomePetPacote ? ` <span style="color:#6c6252; font-weight:normal; font-size:0.85rem;">— 🐾 ${nomePetPacote}</span>` : ''}
                    </strong>

                    <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; font-size:0.85rem; color:#1b1b1b; margin-bottom:12px;">
                        <div>
                            <span style="color:#6c6252;">Total:</span><br>
                            <strong>${total || '-'}</strong>
                        </div>

                        <div>
                            <span style="color:#6c6252;">Restantes:</span><br>
                            <strong>${restantes}</strong>
                        </div>

                        <div>
                            <span style="color:#6c6252;">Validade:</span><br>
                            <strong>${pac.validade ? fd(pac.validade) : '-'}</strong>
                        </div>
                    </div>

                    <div style="border-top:1px solid #e6ddc8; padding-top:10px;">
                        ${servicosPac.length > 0 ? servicosHtml : `<div style="color:#6c6252;">Esse pacote não tem serviços informados.</div>`}
                    </div>
                </div>
            `;
        }).join('')
        : `<div style="color:#6c6252; padding:12px; border:1px dashed #e6ddc8; border-radius:8px;">Nenhum pacote ativo.</div>`;
container.innerHTML = `
    <div id="edit-mode">
            <h4 style="color:#C9A96E; margin:0 0 15px 0;">
                Dados do Cliente
            </h4>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:14px; margin-bottom:16px;">
                <div class="field">
                    <label class="form-label">Nome Completo</label>
                    <input type="text" id="nome-edit" class="form-ctrl" value="${clienteSendoEditado.nome || ''}">
                </div>

                <div class="field">
                    <label class="form-label">WhatsApp</label>
                    <input type="text" id="telefone-edit" class="form-ctrl" value="${clienteSendoEditado.telefone || ''}" oninput="mascaraTelefone(this)">
                </div>

                <div class="field">
                    <label class="form-label">CPF</label>
                    <input type="text" id="cpf-edit" class="form-ctrl" value="${clienteSendoEditado.cpf || clienteSendoEditado.usuario?.cpf || ''}" placeholder="000.000.000-00">
                </div>

                <div class="field">
                    <label class="form-label">E-mail</label>
                    <input type="email" id="email-edit" class="form-ctrl" value="${clienteSendoEditado.email || clienteSendoEditado.usuario?.email || ''}" placeholder="email@exemplo.com">
                </div>
            </div>

            <div style="background: #f2ece0; padding: 15px; border-radius: 8px; border: 1px solid #e6ddc8; margin-bottom:18px;">
                <h4 style="color: #C9A96E; margin-top: 0; margin-bottom: 12px; font-size: 0.95rem;">
                    Editar Endereço
                </h4>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px;">
                    <div class="field">
                        <label class="form-label">CEP</label>
                        <input type="text" id="cep-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.cep || ''}" onblur="buscarCEP(this.value, 'edit')">
                    </div>

                    <div class="field">
                        <label class="form-label">Número</label>
                        <input type="text" id="numero-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.numero || ''}">
                    </div>
                </div>

                <div class="field" style="margin-bottom: 10px;">
                    <label class="form-label">Rua / Logradouro</label>
                    <input type="text" id="logradouro-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.logradouro || ''}">
                </div>

                <div class="field" style="margin-bottom: 10px;">
                    <label class="form-label">Complemento</label>
                    <input type="text" id="complemento-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.complemento || ''}">
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr 70px; gap: 10px;">
                    <div class="field">
                        <label class="form-label">Bairro</label>
                        <input type="text" id="bairro-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.bairro || ''}">
                    </div>

                    <div class="field">
                        <label class="form-label">Cidade</label>
                        <input type="text" id="cidade-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.cidade || ''}">
                    </div>

                    <div class="field">
                        <label class="form-label">UF</label>
                        <input type="text" id="uf-edit" class="form-ctrl" value="${clienteSendoEditado.endereco?.uf || ''}">
                    </div>
                </div>
            </div>

            <h4 style="color:#C9A96E; margin:0 0 12px 0;display:flex;justify-content:space-between;align-items:center;gap:10px">
                <span>Pets do Cliente</span>
                <button type="button" onclick="abrirModalNovoPetParaCliente()" style="background:#17a2b8;color:#fff;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;font-size:.78rem">
                    <i class="fas fa-plus"></i> Adicionar Pet
                </button>
            </h4>

            <div style="margin-bottom:18px;">
                ${petsHtmlEdicao}
            </div>

            <h4 style="color:#C9A96E; margin:0 0 12px 0;">
                Pacotes do Cliente
            </h4>

            <div style="margin-bottom:10px;">
                ${pacotesHtmlEdicao}
            </div>

        </div>
    `;
    
modalCliente.style.setProperty('display', 'block', 'important');
modalCliente.classList.remove('hidden');
}
async function excluirCliente(id) {
    const cliente = listaClientes.find(c => c.id === id);

    if (!cliente) {
        exibirMensagem('Cliente não encontrado.', 'error');
        return;
    }

    const confirmar = await exibirConfirmacao(`Tem certeza que deseja excluir o cliente ${cliente.nome}? Isso também remove os pets e pacotes vinculados a ele.`, {
        titulo: 'Excluir Cliente',
        icone: 'fa-user-times',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    });

    if (!confirmar) {
        return;
    }

    try {
        const params = new URLSearchParams();
        params.append('id', id);

        const resposta = await fetch('../api/clientes/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            exibirMensagem('Cliente excluído com sucesso.', 'success');
            await carregarClientesDoBanco();
        } else {
            const erroTexto = await resposta.text();
            console.error('Erro ao excluir cliente:', erroTexto);

            let detalhe = '';
            try {
                detalhe = JSON.parse(erroTexto).erro || '';
            } catch (parseErr) {
                detalhe = erroTexto;
            }

            exibirMensagem('Não foi possível excluir o cliente' + (detalhe ? ': ' + detalhe : '.'), 'error');
        }
    } catch (erro) {
        console.error('Erro ao excluir cliente:', erro);
        exibirMensagem('Falha de conexão ao excluir cliente.', 'error');
    }
}

function formatarDataPdf(data) {
    if (!data)
        return '-';
    let d = String(data);
    if (d.includes('T'))
        d = d.split('T')[0];
    const partes = d.split('-');
    return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : d;
}

// Monta o bloco de pacotes (valor pago, serviço incluso, validade e sessões) para os PDFs de cliente e de pet
function construirBlocoPacotesPdf(pacotes) {
    if (!pacotes || pacotes.length === 0) {
        return `<p style="color:#6c6252;font-size:12px;padding:10px 0;">Nenhum pacote ativo.</p>`;
    }

    return pacotes.map(pac => {
        const valorFmt = Number(pac.valorPago || 0).toFixed(2).replace('.', ',');
        const dias = pac.diasRestantes;
        const diasFmt = dias === undefined || dias === null
            ? '-'
            : (dias < 0 ? `Vencido há ${Math.abs(dias)} dia(s)` : `${dias} dia(s)`);

        const servicosPac = pac.servicos || [];
        const nomesServicos = servicosPac.map(sv => sv.servicoNome).filter(Boolean).join(' + ') || '-';

        const sessoesRestantes = pac.sessoesRestantes ?? 0;
        const concluido = sessoesRestantes <= 0;
        const badgeStatus = concluido
            ? `<span class="bv">✔ Pacote Concluído</span>`
            : `<span class="ba">Em andamento · ${sessoesRestantes} restante(s)</span>`;

        let html = `<p style="font-size:13px;font-weight:700;color:#b8924a;margin:10px 0 8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">📦 ${pac.pacoteNome || 'Pacote'}${pac.petNome ? ` <span style="font-weight:400;color:#6c6252;">(🐾 ${pac.petNome})</span>` : ''} ${badgeStatus}</p>`;
        html += `<div class="g3">
            <div class="bx"><span class="v" style="font-size:14px">R$ ${valorFmt}</span><span class="l">Valor Pago</span></div>
            <div class="bx"><span class="v" style="font-size:14px">${formatarDataPdf(pac.dataAssinatura)}</span><span class="l">Assinado em</span></div>
            <div class="bx"><span class="v" style="font-size:14px">${diasFmt}</span><span class="l">P/ Vencer</span></div>
        </div>`;
        html += `<p style="font-size:12px;color:#6c6252;margin-bottom:14px;">Serviços inclusos no pacote: <strong>${nomesServicos}</strong> &nbsp;·&nbsp; Sessões que faltam: <strong style="color:${concluido ? '#1a6a2a' : '#b8924a'};">${pac.sessoesRestantes ?? '-'}</strong> de ${pac.sessoesTotais ?? '-'}</p>`;

        return html;
    }).join('');
}

// Ponto de entrada do botão "PDF" do cliente: abre a seleção do tipo de relatório.
function gerarPdfCliente(id, petNome) {
    const cliente = listaClientes.find(c => c.id === id);

    if (!cliente) {
        exibirMensagem('Cliente não encontrado para gerar PDF.', 'error');
        return;
    }

    if (typeof pdfWin !== 'function') {
        exibirMensagem('Gerador de PDF indisponível.', 'error');
        return;
    }

    const antigo = document.getElementById('modal-opcoes-pdf-cliente');
    if (antigo)
        antigo.remove();

    const opcoes = [
        {tipo: 'pacote', icone: '📦', titulo: 'Histórico do pacote aberto', desc: 'Serviços realizados, pendentes e saldo restante do pacote ativo.'},
        {tipo: 'avulsos', icone: '✂️', titulo: 'Histórico de serviços avulsos', desc: 'Todos os serviços avulsos realizados, independentemente de pacotes.'},
        {tipo: 'geral', icone: '📋', titulo: 'Histórico geral', desc: 'Pacotes finalizados, pacotes em aberto e serviços avulsos.'}
    ];

    const overlay = document.createElement('div');
    overlay.id = 'modal-opcoes-pdf-cliente';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
    overlay.onclick = e => {
        if (e.target === overlay)
            overlay.remove();
    };

    overlay.innerHTML = `
        <div style="background:#fff;border-radius:12px;max-width:440px;width:100%;padding:22px;box-shadow:0 10px 40px rgba(0,0,0,0.35);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <h3 style="margin:0;font-size:1.05rem;color:#1b1b1b;">Gerar PDF — ${petNome ? petNome + ' (tutor: ' + (cliente.nome || '') + ')' : (cliente.nome || 'Cliente')}</h3>
                <button type="button" data-fechar style="background:none;border:none;font-size:1.3rem;cursor:pointer;color:#6c6252;">&times;</button>
            </div>
            <p style="font-size:0.8rem;color:#6c6252;margin:0 0 14px;">Selecione o relatório que deseja gerar:</p>
            <div style="display:flex;flex-direction:column;gap:10px;">
                ${opcoes.map(o => `
                <button type="button" data-tipo="${o.tipo}" style="text-align:left;background:#faf7f0;border:1px solid #e6ddc8;border-radius:8px;padding:12px 14px;cursor:pointer;display:flex;gap:12px;align-items:center;transition:.2s;">
                    <span style="font-size:1.5rem;">${o.icone}</span>
                    <span><strong style="display:block;color:#1b1b1b;font-size:0.88rem;">${o.titulo}</strong>
                    <span style="font-size:0.75rem;color:#6c6252;">${o.desc}</span></span>
                </button>`).join('')}
            </div>
        </div>`;

    document.body.appendChild(overlay);

    overlay.querySelector('[data-fechar]').onclick = () => overlay.remove();
    overlay.querySelectorAll('[data-tipo]').forEach(btn => {
        btn.onmouseover = () => {
            btn.style.borderColor = '#C9A96E';
            btn.style.background = '#f5eedd';
        };
        btn.onmouseout = () => {
            btn.style.borderColor = '#e6ddc8';
            btn.style.background = '#faf7f0';
        };
        btn.onclick = () => {
            overlay.remove();
            gerarPdfHistoricoCliente(id, btn.dataset.tipo, petNome);
        };
    });
}

// Pacote com saldo de sessões ainda disponível = pacote aberto.
function pacoteEstaAberto(pac) {
    return (pac.sessoesRestantes ?? 0) > 0;
}

// Detalhe de um pacote: resumo, saldo por serviço (realizadas x pendentes) e sessões em ordem cronológica.
function construirDetalhePacoteHistoricoPdf(pac) {
    let html = construirBlocoPacotesPdf([pac]);

    const servicos = pac.servicos || [];
    if (servicos.length === 0)
        return html;

    html += `<table><thead><tr>
        <th>Serviço do pacote</th>
        <th style="text-align:center;">Contratadas</th>
        <th style="text-align:center;">Realizadas</th>
        <th style="text-align:center;">Pendentes (saldo)</th>
    </tr></thead><tbody>`;
    servicos.forEach(sv => {
        const totais = sv.sessoesTotais ?? 0;
        const restantes = sv.sessoesRestantes ?? 0;
        html += `<tr><td><strong>${sv.servicoNome || '-'}</strong></td>
            <td style="text-align:center;">${totais}</td>
            <td style="text-align:center;">${(sv.sessoesRealizadas || []).length}</td>
            <td style="text-align:center;"><strong>${restantes}</strong></td></tr>`;
    });
    html += `</tbody></table>`;

    const realizadas = [];
    servicos.forEach(sv => (sv.sessoesRealizadas || []).forEach(r => realizadas.push({
            servico: r.servico || sv.servicoNome || '-', data: r.data || '', sessao: r.sessao
        })));
    realizadas.sort((x, y) => (x.data || '').localeCompare(y.data || ''));

    if (realizadas.length > 0) {
        html += `<table><thead><tr><th style="width:90px;">Data</th><th>Serviço realizado</th><th style="text-align:center;">Sessão</th></tr></thead><tbody>`;
        realizadas.forEach(r => {
            html += `<tr><td>${formatarDataPdf(r.data)}</td><td><strong>${r.servico}</strong></td><td style="text-align:center;">${r.sessao ?? '-'}</td></tr>`;
        });
        html += `</tbody></table>`;
    } else {
        html += `<p style="color:#6c6252;font-size:12px;padding:6px 0 12px;">Nenhuma sessão realizada neste pacote até o momento.</p>`;
    }
    return html;
}

// Lista resumida de serviços avulsos: data, pet, serviço e valor.
function construirListaAvulsosResumoPdf(lista, incluirPet) {
    if (!lista || lista.length === 0)
        return `<p style="color:#6c6252;font-size:12px;padding:8px 0 12px;">Nenhum serviço avulso realizado.</p>`;

    let html = `<table><thead><tr><th style="width:80px;">Data</th>${incluirPet ? '<th>Pet</th>' : ''}<th>Serviço</th><th style="text-align:right;">Valor</th></tr></thead><tbody>`;
    lista.forEach(a => {
        html += `<tr><td>${formatarDataPdf(a.data)}</td>${incluirPet ? `<td>${a.pet || '-'}</td>` : ''}<td><strong>${a.servico}</strong></td><td style="text-align:right;">R$ ${Number(a.valor || 0).toFixed(2).replace('.', ',')}</td></tr>`;
    });
    return html + `</tbody></table>`;
}

// Lista resumida de pacotes: nome, pet, serviços inclusos, data e sessões usadas.
function construirListaPacotesResumoPdf(lista, incluirPet, aberto) {
    if (!lista || lista.length === 0)
        return `<p style="color:#6c6252;font-size:12px;padding:8px 0 12px;">${aberto ? 'Nenhum pacote em aberto.' : 'Nenhum pacote finalizado.'}</p>`;

    let html = `<table><thead><tr><th>Pacote</th>${incluirPet ? '<th>Pet</th>' : ''}<th>Serviços</th><th style="width:80px;">Assinado</th><th style="text-align:center;">Sessões</th></tr></thead><tbody>`;
    lista.forEach(pac => {
        const total = pac.sessoesTotais ?? 0;
        const restantes = pac.sessoesRestantes ?? 0;
        const servicos = (pac.servicos || []).map(sv => sv.servicoNome).filter(Boolean).join(', ') || '-';
        const sessoes = aberto
            ? `${total - restantes} de ${total}<br><span style="font-size:10px;color:#7a5a00;">faltam ${restantes}</span>`
            : `${total} de ${total}`;
        html += `<tr><td><strong>${pac.pacoteNome || 'Pacote'}</strong></td>${incluirPet ? `<td>${pac.petNome || '-'}</td>` : ''}<td>${servicos}</td><td>${formatarDataPdf(pac.dataAssinatura)}</td><td style="text-align:center;">${sessoes}</td></tr>`;
    });
    return html + `</tbody></table>`;
}

function gerarPdfHistoricoCliente(id, tipo, petNome) {
    const cliente = listaClientes.find(c => c.id === id);
    if (!cliente) {
        exibirMensagem('Cliente não encontrado para gerar PDF.', 'error');
        return;
    }

    const titulos = {
        pacote: 'Histórico do Pacote Aberto',
        avulsos: 'Histórico de Serviços Avulsos',
        geral: 'Histórico Geral'
    };

    const petLower = (petNome || '').toLowerCase();
    // Com pet informado, mantém só os pacotes e serviços deste pet.
    const pacotes = (cliente.pacotes || [])
        .filter(pac => !petLower || !pac.petNome || pac.petNome.toLowerCase() === petLower)
        .sort((a, b) => (a.dataAssinatura || '').localeCompare(b.dataAssinatura || ''));
    const abertos = pacotes.filter(pacoteEstaAberto);
    const finalizados = pacotes.filter(p => !pacoteEstaAberto(p));
    // Ordem cronológica (mais antigo primeiro) para leitura do histórico
    const avulsos = coletarHistoricoServicosCliente(cliente.nome)
        .filter(r => !r.isPacote && (!petLower || (r.pet || '').toLowerCase() === petLower)).reverse();

    let body = `<div class="ph"><div class="pt">🐾 Cantinho do Banho</div><div class="ps">${titulos[tipo]} · Emitido em ${new Date().toLocaleDateString('pt-BR')}</div></div>`;
    if (tipo === 'geral') {
        // Histórico geral: cabeçalho enxuto — só cliente, pet(s) e telefone
        const nomesPets = petNome || (cliente.pets || []).map(x => x.nome).filter(Boolean).join(', ') || '—';
        body += `<div class="g3">
        <div class="bx"><span class="v" style="font-size:14px">${cliente.nome || '-'}</span><span class="l">Cliente</span></div>
        <div class="bx"><span class="v" style="font-size:14px">🐾 ${nomesPets}</span><span class="l">Pet</span></div>
        <div class="bx"><span class="v" style="font-size:14px">${cliente.telefone || '—'}</span><span class="l">Telefone</span></div>
    </div>`;
    } else if (petNome) {
        const pet = (cliente.pets || []).find(x => (x.nome || '').toLowerCase() === petLower) || {};
        body += `<div class="g3">
        <div class="bx"><span class="v" style="font-size:14px">🐾 ${petNome}</span><span class="l">Pet${pet.raca ? ' · ' + pet.raca : ''}</span></div>
        <div class="bx"><span class="v" style="font-size:14px">${cliente.nome || '-'}</span><span class="l">Tutor</span></div>
        <div class="bx"><span class="v" style="font-size:14px">${cliente.telefone || '—'}</span><span class="l">WhatsApp</span></div>
    </div>`;
    } else {
        body += `<div class="g3">
        <div class="bx"><span class="v" style="font-size:14px">${cliente.nome || '-'}</span><span class="l">Cliente</span></div>
        <div class="bx"><span class="v" style="font-size:14px">${cliente.telefone || '—'}</span><span class="l">WhatsApp</span></div>
        <div class="bx"><span class="v">${(cliente.pets && cliente.pets.length) || 0}</span><span class="l">Pets Cadastrados</span></div>
    </div>`;
    }

    const secPacotes = (titulo, lista, vazio) => {
        let h = `<div class="sec">${titulo} (${lista.length})</div>`;
        h += lista.length ? lista.map(construirDetalhePacoteHistoricoPdf).join('')
                : `<p style="color:#6c6252;font-size:12px;padding:10px 0;">${vazio}</p>`;
        return h;
    };
    const secAvulsos = () => `<div class="sec" style="color:#1a3a8a;">Serviços Avulsos (${avulsos.length} registros)</div>`
                + construirTabelaHistoricoServicosPdf(avulsos, true);

    if (tipo === 'pacote') {
        body += secPacotes('Pacote em Aberto', abertos, 'Este cliente não possui pacote aberto.');
    } else if (tipo === 'avulsos') {
        body += secAvulsos();
    } else {
        // Histórico geral: três listas simples, sem detalhamento sessão a sessão
        body += `<div class="sec" style="color:#1a3a8a;">Serviços Avulsos (${avulsos.length})</div>`;
        body += construirListaAvulsosResumoPdf(avulsos, !petNome);
        body += `<div class="sec">Pacotes Finalizados (${finalizados.length})</div>`;
        body += construirListaPacotesResumoPdf(finalizados, !petNome, false);
        body += `<div class="sec">Pacotes em Aberto (${abertos.length})</div>`;
        body += construirListaPacotesResumoPdf(abertos, !petNome, true);
    }

    pdfWin(titulos[tipo] + ' — ' + (petNome || cliente.nome), body);
}

// Junta agendamentos (avulsos e sessões de pacote) + vendas manuais de serviço avulso
// de TODOS os pets do cliente, num formato único pronto para a tabela do PDF.
function coletarHistoricoServicosCliente(nomeCliente) {
    const nomeClienteLower = (nomeCliente || '').toLowerCase();
    const todosServicos = (typeof historico !== 'undefined' && typeof agenda !== 'undefined') ? [...historico, ...agenda] : [];

    const doAgendamento = todosServicos
        .filter(a => (a.dono || '').toLowerCase() === nomeClienteLower)
        .map(a => {
            let valorFloat = parseFloat(String(a.valor || 0).replace(',', '.'));
            const isPacote = a.vendaPacote || a.pacoteNome || a.pacoteId || a.pacote ||
                    (a.formaPagamento && String(a.formaPagamento).toLowerCase().includes('pacote')) ||
                    (a.formaPag && String(a.formaPag).toLowerCase().includes('pacote')) ||
                    (valorFloat === 0 && (a.statusPag || '').toUpperCase() === 'PAGO');
            let dataLimpa = a.data || '';
            if (dataLimpa.includes('T'))
                dataLimpa = dataLimpa.split('T')[0];
            return {
                pet: a.pet || '-',
                data: dataLimpa,
                hora: a.hora || '',
                servico: a.servico || '-',
                valor: valorFloat,
                funcionario: a.funcionario && a.funcionario !== 'null' ? a.funcionario : null,
                isPacote: isPacote,
                pacoteNome: a.pacoteNome || 'Pacote',
                sessaoUsada: a.sessaoUtilizada || a.sessao || '?'
            };
        });

    const doVendaManual = (typeof window.vendasAtual !== 'undefined' ? window.vendasAtual : [])
        .filter(v => v.tipo === 'SERVICO' && (v.cliente || '').toLowerCase() === nomeClienteLower)
        .map(v => {
            const dt = v.data || '';
            const [dataRaw, horaRaw] = dt.includes('T') ? dt.split('T') : [dt, ''];
            return {
                pet: v.pet || '-',
                data: dataRaw,
                hora: horaRaw,
                servico: v.descricao || 'Serviço Avulso',
                valor: v.valor || 0,
                funcionario: null,
                isPacote: false,
                pacoteNome: '',
                sessaoUsada: ''
            };
        });

    return [...doAgendamento, ...doVendaManual].sort((a, b) =>
        ((b.data || '') + (b.hora || '')).localeCompare((a.data || '') + (a.hora || ''))
    );
}

// Monta a tabela de histórico de serviços (usada tanto no PDF do cliente quanto no do pet),
// no mesmo formato: Data, Serviço, Profissional e Valor/Origem (com a etiqueta "Uso de Pacote"
// quando a sessão veio de um pacote em vez de pagamento avulso).
function construirTabelaHistoricoServicosPdf(lista, incluirPet) {
    if (!lista || lista.length === 0) {
        return `<p style="color:#6c6252;font-size:12px; text-align:center; padding: 20px 0;">Nenhum serviço registrado.</p>`;
    }

    let html = `<table>
                <thead>
                    <tr>
                        ${incluirPet ? '<th>Pet</th>' : ''}
                        <th style="width: 80px;">Data</th>
                        <th>Serviço Executado</th>
                        <th>Profissional</th>
                        <th style="text-align: right;">Valor / Origem</th>
                    </tr>
                </thead>
                <tbody>`;

    lista.forEach(a => {
        const dataFormatada = typeof fd === 'function' ? fd(a.data) : (a.data || '').split('-').reverse().join('/');
        const horaFormatada = a.hora ? a.hora.substring(0, 5) : '';

        let valorFmt;
        if (a.isPacote) {
            valorFmt = `<span class="bb">USO DE PACOTE</span><br><span style="font-size:9px; color:#6c6252; display:block; margin-top:4px;">${a.pacoteNome || 'Pacote'} (Sessão ${a.sessaoUsada || '?'})</span>`;
        } else {
            valorFmt = `<strong>R$ ${Number(a.valor || 0).toFixed(2).replace('.', ',')}</strong>`;
        }

        html += `<tr>
                    ${incluirPet ? `<td>${a.pet}</td>` : ''}
                    <td>${dataFormatada}<br><span style="color:#6c6252; font-size:10px;">${horaFormatada}</span></td>
                    <td><strong>${a.servico}</strong></td>
                    <td>${a.funcionario || '—'}</td>
                    <td style="text-align: right;">${valorFmt}</td>
                 </tr>`;
    });

    html += `</tbody></table>`;
    return html;
}
