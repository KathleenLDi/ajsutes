let ultimoHashDados = "";
let horariosSemana = [];
let servicosCadastrados = [];
let limitePorHorarioGlobal = 3;


function pararAnimacaoSync(icone) {
    if (icone) {
        icone.classList.remove('fa-spin');

        if (icone.style.color !== 'rgb(199, 122, 122)' && icone.style.color !== '#c77a7a') {
            icone.style.color = '#ccc';
        }
    }
}

async function carregarAgendaDoBanco(silencioso = false) {
    const el = document.getElementById('lista-agenda');

    const iconeSync = document.getElementById('icone-sync');
    if (iconeSync) {
        iconeSync.classList.add('fa-spin'); //  girar
        iconeSync.style.color = '#C9A96E';
    }

    const elementoFocado = document.activeElement;
    const idFocado = elementoFocado ? elementoFocado.id : null;
    let cursorInicio = null;
    let cursorFim = null;

    if (idFocado && (elementoFocado.tagName === 'INPUT' || elementoFocado.tagName === 'TEXTAREA')) {
        try {
            cursorInicio = elementoFocado.selectionStart;
            cursorFim = elementoFocado.selectionEnd;
        } catch (e) {
        } // Alguns inputs como type="date" não usam selection
    }

    if (el && !silencioso) {
        el.innerHTML = `
            <div class="loading-state" style="grid-column: 1/-1; text-align: center; padding: 50px;">
                <i class="fas fa-circle-notch fa-spin" style="font-size: 2rem; color: #C9A96E; margin-bottom: 10px;"></i>
                <p>Sincronizando agenda com o servidor...</p>
            </div>`;
    }

    try {
        const resposta = await fetch('../api/agendamentos/listar');
        if (!resposta.ok)
            throw new Error("Erro ao buscar agenda");

        const todosOsAgendamentos = await resposta.json();

        const novoHash = JSON.stringify(todosOsAgendamentos);

        if (silencioso && novoHash === ultimoHashDados) {
            if (iconeSync) {
                setTimeout(() => {
                    iconeSync.classList.remove('fa-spin');
                    iconeSync.style.color = '#ccc'; // Volta pro cinza
                }, 600);
            }
            return;
        }

        ultimoHashDados = novoHash;

        novos = todosOsAgendamentos.filter(a =>
            a.status === 'Novo' || a.status === 'novo'
        );

        agenda = todosOsAgendamentos.filter(a =>
            a.status === 'Confirmado' || a.status === 'confirmado'
        );

        pendentes = todosOsAgendamentos.filter(a =>
            a.status === 'Pendente' || a.status === 'pendente'
        );

        historico = todosOsAgendamentos.filter(a =>
            a.status === 'Concluido' || a.status === 'concluido'
        );

        retirada = todosOsAgendamentos.filter(a =>
            a.status === 'Retirada' || a.status === 'retirada'
        );

        recusados = todosOsAgendamentos.filter(a =>
            a.status === 'Recusado' || a.status === 'recusado');

        if (typeof renderNovos === 'function')
            renderNovos();
        if (typeof renderAgenda === 'function')
            renderAgenda();
        if (typeof renderPendentes === 'function')
            renderPendentes();
        if (typeof renderRetirada === 'function')
            renderRetirada();
        if (typeof renderRecusados === 'function')
            renderRecusados();

        if (typeof atualizarBadges === 'function') {
            atualizarBadges();
        }

        if (idFocado) {
            const elementoParaFocar = document.getElementById(idFocado);
            if (elementoParaFocar) {
                elementoParaFocar.focus(); // Devolve o clique/foco

                if (cursorInicio !== null && cursorFim !== null) {
                    try {
                        elementoParaFocar.setSelectionRange(cursorInicio, cursorFim);
                    } catch (e) {
                    }
                }
            }
        }

        if (!document.getElementById('page-dashboard')?.classList.contains('hidden')) {
            if (typeof renderDashboard === 'function')
                renderDashboard();
        }
        if (!document.getElementById('page-pagamentos')?.classList.contains('hidden')) {
            if (typeof renderPagamentos === 'function')
                renderPagamentos();
        }
        if (!document.getElementById('page-clientes')?.classList.contains('hidden')) {
            if (typeof renderClientes === 'function')
                renderClientes();
            if (typeof renderPetsHistorico === 'function')
                renderPetsHistorico();
        }
        if (iconeSync) {
            setTimeout(() => {
                iconeSync.classList.remove('fa-spin');
                iconeSync.style.color = '#ccc'; // Volta pro cinza
            }, 600);
        }
    } catch (erro) {
        if (iconeSync) {
            iconeSync.classList.remove('fa-spin');
            iconeSync.style.color = '#ff0000';
        }
        if (el) {
            el.innerHTML = `<p style="color:red; text-align:center; font-weight:bold; font-size: 1.1rem; padding: 20px;">
                🚨 ERRO NO JS: ${erro.message}
            </p>`;
        }
}
}

async function carregarLimiteAgendamento() {
    try {
        const resposta = await fetch('../api/config/limite');
        if (resposta.ok) {
            const dados = await resposta.json();
            limitePorHorarioGlobal = dados.limitePorHorario || 3;
        }
    } catch (erro) {
        console.error("Erro ao carregar o limite de horários:", erro);
        limitePorHorarioGlobal = 3;
    }
}

function renderNovos() {
    const busca = (document.getElementById('busca-novos')?.value || '').toLowerCase();
    const ordem = document.getElementById('ordenacao-novos')?.value || 'asc';
    const lista = novos.filter(a => {
        const nomePet = a.pet || '';
        const nomeDono = a.dono || '';
        const nomeServico = a.servico || '';
        return (nomePet + nomeDono + nomeServico).toLowerCase().includes(busca);
    }).sort((a, b) => {
        const dhA = (a.data || '') + (a.hora || '');
        const dhB = (b.data || '') + (b.hora || '');
        return ordem === 'desc' ? dhB.localeCompare(dhA) : dhA.localeCompare(dhB);
    });

    const el = document.getElementById('lista-novos');

    if (!el)
        return;

    if (!lista.length) {
        el.innerHTML = `<div class="empty-state" style="padding: 30px; text-align: center; border-radius: 8px; border: 1px dashed #ccc;"><i class="fas fa-bell-slash" style="font-size: 2rem; color: #C9A96E; margin-bottom: 10px;"></i><p>Nenhum pedido novo no momento.</p></div>`;
        return;
    }

    const clientesCadastrados = typeof listaClientes !== 'undefined' ? listaClientes : [];

    const limitePorHorario = limitePorHorarioGlobal;

    const agora = new Date();
    const hojeIso = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
    const horaAtual = String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');

    el.innerHTML = lista.map(a => {
        const telContato = cleanTel(a.contato || '');
        let cli = clientesCadastrados.find(c => (telContato.length >= 8 && cleanTel(c.telefone || '') === telContato) || (c.nome === a.dono));
        const temPacote = typeof verificarPacoteValido === 'function' ? verificarPacoteValido(a.dono, a.pet, a.servico) : false;

        const linkWhats = a.contato
                ? `<a href="https://wa.me/55${cleanTel(a.contato)}" target="_blank" onclick="event.stopPropagation()" style="color:#25d366; text-decoration: none; font-weight: 500;"><i class="fab fa-whatsapp"></i> ${a.contato}</a>`
                : `<span style="opacity: 0.6;"><i class="fas fa-phone-slash"></i> Sem contato</span>`;

        let dataReqIso = a.data || '';
        if (dataReqIso.includes('/')) {
            const p = dataReqIso.split('/');
            dataReqIso = `${p[2]}-${p[1]}-${p[0]}`;
        }
        const horaPedida = (a.hora || '').substring(0, 5);

        let horasLoja = typeof obterHorariosDoDia === 'function' ? obterHorariosDoDia(dataReqIso) : [];
        const lojaFechada = horasLoja.length === 0;

        let abertura = "00:00";
        let fechamento = "23:59";
        let foraDoHorario = false;

        if (!lojaFechada) {
            abertura = horasLoja[0];
            fechamento = horasLoja[horasLoja.length - 1];
            if (horaPedida < abertura || horaPedida > fechamento) {
                foraDoHorario = true;
            }
        }

        const agendamentosNesteHorario = agenda.filter(ag => {
            let agIso = ag.data;
            if (ag.data && ag.data.includes('/')) {
                const p = ag.data.split('/');
                agIso = `${p[2]}-${p[1]}-${p[0]}`;
            }
            const agHora = (ag.hora || '').substring(0, 5);
            return agIso === dataReqIso && agHora === horaPedida && (ag.status === 'Confirmado' || ag.status === 'Retirada');
        }).length;

        const limiteAtingido = agendamentosNesteHorario >= limitePorHorario;
        const isDataPassada = dataReqIso < hojeIso;
        const isHoraPassadaHoje = dataReqIso === hojeIso && horaPedida < horaAtual;

        // Continua bloqueando silenciosamente o aceite de horários indisponíveis
        // (loja fechada, fora do expediente, limite de horário atingido), sem exibir o aviso na tela.
        const isDisponivel = !isDataPassada && !isHoraPassadaHoje && !lojaFechada && !foraDoHorario && !limiteAtingido;

        return `
        <div class="agenda-card cartao-expansivel" style="border-left: 5px solid ${isDisponivel ? '#17a2b8' : '#dc3545'}; padding: 20px; margin-bottom: 20px; transition: all 0.3s ease;">
            <div class="ac-header" style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 15px;">
                <div>
                    <h3 style="margin: 0 0 5px 0; font-size: 1.2rem; font-weight: 700;">
                        <i class="fas fa-paw" style="color:#17a2b8; margin-right: 6px;"></i> ${a.pet} <small style="opacity: 0.7; font-weight: normal; font-size: 0.9rem;">(${a.tipo || 'Pet'}${a.raca ? ' · ' + a.raca : ''}${a.porte ? ' · Porte ' + a.porte : ''})</small>
                    </h3>
                    <div style="margin-top: 4px; font-size: 0.95rem; opacity: 0.85;">
                        <i class="fas fa-user" style="color:#C9A96E; margin-right: 4px;"></i> ${a.dono} &nbsp;|&nbsp; ${linkWhats}
                    </div>
                </div>
                <div style="text-align:right; display: flex; flex-direction: column; gap: 5px; align-items: flex-end;">
                    <span class="badge" style="background-color: rgba(23, 162, 184, 0.15); color: #17a2b8; border: 1px solid #17a2b8; font-size: 0.75rem; padding: 4px 10px; border-radius: 12px; font-weight: 600;"><i class="fas fa-star"></i> Novo Pedido</span>
                    ${temPacote ? `<span class="badge" style="background-color: rgba(133, 100, 4, 0.15); color: #d39e00; border: 1px solid #ffeeba; font-size: 0.7rem; padding: 3px 8px; border-radius: 12px;"><i class="fas fa-box-open"></i> Pacote Ativo</span>` : ''}
                    ${cli && cli.temUsuario
                ? `<span class="badge" style="background-color: rgba(40, 167, 69, 0.15); color: #28a745; border: 1px solid #c3e6cb; font-size: 0.7rem; padding: 3px 8px; border-radius: 12px;"><i class="fas fa-address-book"></i> Cadastrado</span>`
                : `<span class="badge" style="background-color: rgba(150, 150, 150, 0.1); color: #888; border: 1px dashed #555; font-size: 0.7rem; padding: 3px 8px; border-radius: 12px;"><i class="fas fa-user-slash"></i> Sem cadastro</span>`
                }
                </div>
            </div>

            <div style="border: 1px solid rgba(150, 150, 150, 0.2); padding: 12px 15px; border-radius: 6px; margin-bottom: 15px;">
                <div style="margin-bottom: 8px; font-size: 1rem;">
                    <strong>Serviço Solicitado:</strong> <span class="badge" style="background: #C9A96E; color: #fff; padding: 4px 8px; border-radius: 4px; font-weight: normal;">${a.servico}</span>
                </div>
                <div style="font-size: 0.9rem; margin-bottom: 5px;">
                    <i class="far fa-calendar-alt" style="color:#17a2b8; margin-right: 5px;"></i> <strong>Data sugerida:</strong> ${typeof fd === 'function' ? fd(a.data) : a.data} às ${horaPedida}
                </div>
                
                ${a.obs ? `<div style="font-size: 0.85rem; margin-top: 8px; border-left: 3px solid #C9A96E; padding-left: 8px; opacity: 0.8;"><em><i class="fas fa-info-circle" style="color:#C9A96E;"></i> ${a.obs}</em></div>` : ''}
                ${temPacote ? `<div style="font-size: 0.8rem; color: #d39e00; margin-top: 8px; background: rgba(255, 243, 205, 0.1); border: 1px dashed #ffeeba; padding: 5px; border-radius: 4px;"><i class="fas fa-exclamation-triangle"></i> Cliente possui pacote. O serviço será descontado na conclusão.</div>` : ''}
            </div>

            <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 15px; border-top: 1px solid rgba(150, 150, 150, 0.2); padding-top: 15px;">
                <button onclick="recusarPedido(${a.id}, this)" style="background: transparent; color: #dc3545; border: 1px solid #dc3545; padding: 8px 15px; border-radius: 6px; cursor: pointer; font-weight: 600; transition: all 0.2s;" onmouseover="this.style.background='rgba(220, 53, 69, 0.1)';" onmouseout="this.style.background='transparent';">
                    <i class="fas fa-clock"></i> Mover p/ Pendentes
                </button>
                
                <button onclick="aceitarPedido(${a.id}, this, '${a.data}', '${a.hora}', '${a.pet}')" 
                    ${!isDisponivel ? 'disabled' : ''} 
                    style="background: ${isDisponivel ? '#28a745' : '#ccc'}; color: #fff; border: none; padding: 8px 15px; border-radius: 6px; font-weight: 600; cursor: ${isDisponivel ? 'pointer' : 'not-allowed'}; transition: all 0.2s;">
                    <i class="fas fa-check"></i> Aceitar Pedido
                </button>
            </div>
        </div>`;
    }).join('');
}

function renderPendentes() {
    const busca = (document.getElementById('busca-pend')?.value || '').toLowerCase();
    const ordem = document.getElementById('ordenacao-pend')?.value || 'asc';
    const el = document.getElementById('lista-pendentes');

    if (!el)
        return;

    const lista = pendentes
            .filter(a => {
                const texto = `${a.pet || ''}${a.dono || ''}${a.servico || ''}${a.contato || ''}`.toLowerCase();
                return texto.includes(busca);
            })
            .sort((a, b) => {
                const dhA = (a.data || '') + (a.hora || '');
                const dhB = (b.data || '') + (b.hora || '');
                return ordem === 'desc' ? dhB.localeCompare(dhA) : dhA.localeCompare(dhB);
            });

    if (!lista.length) {
        el.innerHTML = `
            <div class="empty-state" style="padding: 30px; text-align: center;">
                <i class="fas fa-clock" style="font-size: 2rem; color:#c77a7a;"></i>
                <p>Nenhum pedido pendente no momento.</p>
            </div>`;
        return;
    }

    const dataAtual = new Date();
    dataAtual.setMinutes(dataAtual.getMinutes() - dataAtual.getTimezoneOffset());
    const dataMinima = dataAtual.toISOString().split('T')[0];

    el.innerHTML = lista.map(a => {

        const contatoLimpo = cleanTel(a.contato || '');
        const linkWhats = a.contato
                ? `<a href="https://wa.me/55${contatoLimpo}" target="_blank" onclick="event.stopPropagation()" style="color:#25d366">
                 ${a.contato}
               </a>`
                : `<span style="color:#777">Sem contato</span>`;

        return `
        <div class="pendente-card">

            <div class="pc-header">
                <div>
                    <div class="pc-pet">
                        <i class="fas fa-paw" style="color:#c77a7a;margin-right:6px;font-size:.8rem"></i>
                        ${a.pet || 'Sem nome'} <small>(${a.tipo || '-'}${a.raca ? ' · ' + a.raca : ''}${a.porte ? ' · Porte ' + a.porte : ''})</small>
                    </div>
                    <div class="pc-dono">
                        ${a.dono || 'Sem dono'} · ${linkWhats}
                    </div>
                </div>
                <span class="badge-pend-red">Pendente</span>
            </div>

            <div class="pc-info">
                <span><i class="fas fa-scissors"></i> ${a.servico || '-'}</span>
                <span><i class="fas fa-calendar"></i> ${fd(a.data)} às ${a.hora || '--:--'}</span>
                ${a.obs ? `<span><i class="fas fa-sticky-note"></i> ${a.obs}</span>` : ''}
            </div>

            <div class="section-lbl">Reagendar</div>

            <div class="pc-reagen">
                <div class="field">
                    <label>Nova Data</label>
                    <input 
                        type="date" 
                        id="pnd-data-${a.id}" 
                        value="${a.data}" 
                        min="${dataMinima}" 
                        onchange="verificarDisponibilidade(${a.id})"
                    />
                </div>

                <div class="field">
                    <label>Nova Hora</label>
                    <input 
                        type="time" 
                        id="pnd-hora-${a.id}" 
                        value="${a.hora}" 
                        onchange="verificarDisponibilidade(${a.id})"
                    />
                </div>

                <div id="pnd-disp-${a.id}" style="width:100%; font-size:0.72rem; margin-top:4px;"></div>

                <button type="button" class="btn-wpp-pend" style="width:100%; justify-content:center;" onclick="sugerirReagendamento(${a.id}, '${a.contato || ''}', '${a.dono || ''}', '${a.pet || ''}')">
                    <i class="fab fa-whatsapp"></i> Enviar Novo Horário
                </button>
            </div>

            <div class="pc-actions">
                <button class="btn-confirmar-pend" onclick="confirmarPendente(${a.id})">
                    <i class="fas fa-check"></i> Confirmar
                </button>

                <button class="btn-excluir-pend" onclick="excluirPendente(${a.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>

        </div>`;
    }).join('');

    lista.forEach(a => {
        verificarDisponibilidade(a.id);
    });
}

function renderAgenda() {
    const busca = (document.getElementById('busca-agenda')?.value || '').toLowerCase();
    const filData = document.getElementById('filtro-data-agenda')?.value || '';
    const ordem = document.getElementById('ordenacao-agenda')?.value || 'asc';

    const lista = agenda.filter(a => {
        const nomePet = a.pet || '';
        const nomeDono = a.dono || '';
        const nomeServico = a.servico || '';

        const matchBusca = (nomePet + nomeDono + nomeServico).toLowerCase().includes(busca);
        const matchData = filData ? a.data === filData : true;

        return matchBusca && matchData;
    }).sort((a, b) => {
        const dhA = (a.data || '') + (a.hora || '');
        const dhB = (b.data || '') + (b.hora || '');
        return ordem === 'desc' ? dhB.localeCompare(dhA) : dhA.localeCompare(dhB);
    });

    const el = document.getElementById('lista-agenda');
    if (!el)
        return;

    if (!lista.length) {
        el.innerHTML = `<div class="empty-state"><i class="fas fa-calendar-check" style="color:#5ac75a; font-size: 2rem; margin-bottom: 10px;"></i><p>Nenhum agendamento encontrado</p></div>`;
        return;
    }

    const clientesCadastrados = (listaClientes);

    el.innerHTML = lista.map(a => {

        const telContato = cleanTel(a.contato || '');
        const donoAgendamento = (a.dono || '').trim().toLowerCase();

        let cli = clientesCadastrados.find(c => {
            const telCli = cleanTel(c.telefone || '');
            const nomeCli = (c.nome || '').trim().toLowerCase();
            return (telContato.length >= 8 && telCli === telContato) || (nomeCli === donoAgendamento && nomeCli !== '');
        });


        const temPacote = verificarPacoteValido(a.dono, a.pet, a.servico);

        const entradaPet = a.entrada_pet || a.entradaPet || '';
        const saidaPet = a.saida_pet || a.saidaPet || '';
        const observacoes = a.obs || '';

        // =======================================================================
        // 🎨 4. HTML DO CARTÃO DA AGENDA
        // =======================================================================
        return `
            <div class="agenda-card agenda-confirmada-card" style="border-left: 5px solid #28a745;">
              <div class="ac-header" style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
                <div>
                  <div class="ac-pet" style="font-size: 0.95rem; font-weight: 700; margin-bottom: 2px;">
                    <i class="fas fa-paw" style="color:#C9A96E;margin-right:6px;font-size:.8rem"></i>${a.pet} <small style="font-weight: normal; opacity: 0.7;">(${a.tipo}${a.raca ? ' · ' + a.raca : ''}${a.porte ? ' · Porte ' + a.porte : ''})</small>
                  </div>
                  <div class="ac-dono" style="font-size: 0.78rem;">
                    <i class="fas fa-user" style="color:#C9A96E; margin-right: 4px;"></i> ${a.dono} · <a href="https://wa.me/55${cleanTel(a.contato)}" target="_blank" style="color:#25d366"><i class="fab fa-whatsapp"></i> ${a.contato}</a>
                  </div>
                </div>
                
                <div style="text-align:right; display: flex; flex-direction: column; gap: 5px; align-items: flex-end;">
                  <span class="badge" style="background-color: rgba(40, 167, 69, 0.15); color: #28a745; border: 1px solid #c3e6cb; font-size: 0.75rem; padding: 4px 10px; border-radius: 12px; font-weight: 600;">Confirmado</span>
                  ${cli && cli.temUsuario
                ? `<span class="badge" style="background-color: rgba(40, 167, 69, 0.15); color: #28a745; border: 1px solid #c3e6cb; font-size: 0.7rem; padding: 3px 8px; border-radius: 12px;"><i class="fas fa-address-book"></i> Cadastrado</span>`
                : `<span class="badge" style="background-color: rgba(150, 150, 150, 0.1); color: #888; border: 1px dashed #555; font-size: 0.7rem; padding: 3px 8px; border-radius: 12px;"><i class="fas fa-user-slash"></i> S/ Cad.</span>`
                }
                                  ${temPacote ? `<span class="badge" style="background-color: rgba(133, 100, 4, 0.15); color: #d39e00; border: 1px solid #ffeeba; font-size: 0.7rem; padding: 3px 8px; border-radius: 12px;"><i class="fas fa-box-open"></i> Pacote Ativo</span>` : ''}
                  <div style="font-size:.75rem;color:#C9A96E;margin-top:4px"><i class="far fa-calendar-alt"></i> ${fd(a.data)} às ${a.hora}</div>
                </div>
              </div>
              
              <div style="margin-bottom:10px">
                <strong>Serviço:</strong> <span class="badge badge-amarelo">${a.servico}</span>
              </div>
              
              <div class="ac-grid" style="background: rgba(0,0,0,0.02); padding: 10px; border-radius: 6px; border: 1px solid #eee; margin-bottom: 8px;">

                <div class="ag-field"><label>Entrada do Pet</label>
                  <input type="time" class="inp-entrada" value="${entradaPet}" />
                </div>

                <div class="ag-field"><label>Saída do Pet</label>
                  <input type="time" class="inp-saida" value="${saidaPet}" />
                </div>

              </div>
              
              <div class="ac-obs" style="margin-bottom:8px">
                <label>Observações</label>
                <textarea class="txt-obs" rows="1" placeholder="Notas internas...">${observacoes}</textarea>
              </div>
              
              <div class="ac-footer" style="display: flex; gap: 8px; justify-content: flex-end; border-top: 1px solid rgba(150, 150, 150, 0.2); padding-top: 8px;">
                <button class="btn-save-agenda" onclick="salvarAgendaManual(${a.id}, this)" style="background: transparent; color: #17a2b8; border: 1px solid #17a2b8; padding: 8px 15px; border-radius: 6px; cursor: pointer; font-weight: 600;"><i class="fas fa-save"></i> Salvar</button>
                <button class="btn-concluir" onclick="concluirAtendimento(${a.id}, this)" style="background: #28a745; color: #fff; border: none; padding: 8px 15px; border-radius: 6px; font-weight: 600; cursor: pointer;"><i class="fas fa-check-double"></i> Concluir Serviço</button>
              </div>
            </div>`;
    }).join('');
}

// ═══════════════════════════════════════════════════
// NOVO AGENDAMENTO MANUAL (criado pelo admin)
// ═══════════════════════════════════════════════════
function abrirModalAgendamentoManual() {
    const form = document.getElementById('form-agendamento-manual');
    if (form)
        form.reset();

    const hoje = new Date();
    const hojeIso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    const campoData = document.getElementById('am-data');
    if (campoData)
        campoData.value = hojeIso;

    document.getElementById('modal-agendamento-manual')?.classList.remove('hidden');
    popularSelectServicoManual();
}

function fecharModalAgendamentoManual() {
    document.getElementById('modal-agendamento-manual')?.classList.add('hidden');
}

async function popularSelectServicoManual() {
    const sel = document.getElementById('am-servico');
    if (!sel)
        return;

    sel.innerHTML = '<option value="" disabled selected>Carregando serviços...</option>';

    if (!servicosCadastrados || servicosCadastrados.length === 0) {
        await carregarServicosDoBanco();
    }

    if (!servicosCadastrados || servicosCadastrados.length === 0) {
        sel.innerHTML = '<option value="" disabled selected>Nenhum serviço cadastrado</option>';
        return;
    }

    sel.innerHTML = '<option value="" disabled selected>Selecione...</option>' +
            servicosCadastrados.map(s => `<option value="${s.id}">${s.nome}</option>`).join('');
}

async function salvarAgendamentoManual(event) {
    event.preventDefault();

    const nomeDono = document.getElementById('am-nome-dono').value.trim();
    const telefone = document.getElementById('am-telefone').value.trim();
    const nomePet = document.getElementById('am-nome-pet').value.trim();
    const tipoPet = document.getElementById('am-tipo-pet').value;
    const portePet = document.getElementById('am-porte-pet').value;
    const racaPet = document.getElementById('am-raca-pet').value.trim();
    const servicoId = document.getElementById('am-servico').value;
    const data = document.getElementById('am-data').value;
    const hora = document.getElementById('am-hora').value;

    if (!nomeDono || !telefone || !nomePet || !tipoPet || !portePet || !racaPet || !servicoId || !data || !hora) {
        exibirMensagem('Preencha todos os campos obrigatórios.', 'info');
        return;
    }

    const btn = document.getElementById('btn-salvar-agendamento-manual');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
    btn.disabled = true;

    try {
        const params = new URLSearchParams();
        params.append('nomeDono', nomeDono);
        params.append('telefone', telefone);
        params.append('nomePet', nomePet);
        params.append('racaPet', racaPet);
        params.append('portePet', portePet);
        params.append('tipo', tipoPet);
        params.append('servico', servicoId);
        params.append('data', data);
        params.append('hora', hora);

        const respCriar = await fetch('../api/agendar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'},
            body: params
        });

        const dadosCriar = await respCriar.json();

        if (!respCriar.ok || !dadosCriar.id) {
            throw new Error(dadosCriar.erro || dadosCriar.mensagem || 'Falha ao criar o agendamento.');
        }

        const paramsConfirmar = new URLSearchParams();
        paramsConfirmar.append('id', dadosCriar.id);
        paramsConfirmar.append('status', 'Confirmado');

        const respConfirmar = await fetch('../api/agendamentos/confirmar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: paramsConfirmar
        });

        if (!respConfirmar.ok) {
            const errData = await respConfirmar.json().catch(() => ({}));
            throw new Error(errData.erro || 'Agendamento criado, mas houve falha ao confirmar automaticamente.');
        }

        exibirMensagem('Agendamento manual criado e confirmado com sucesso!', 'success');
        fecharModalAgendamentoManual();
        await carregarAgendaDoBanco(true);

    } catch (erro) {
        console.error('Erro ao salvar agendamento manual:', erro);
        exibirMensagem('Erro: ' + erro.message, 'error');
    } finally {
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

function renderRetirada() {
    const busca = (document.getElementById('busca-retirada')?.value || '').toLowerCase();

    const ordem = document.getElementById('ordenacao-retirada')?.value || 'asc';

    const lista = retirada.filter(a => {
        const nomePet = a.pet || '';
        const nomeDono = a.dono || '';
        const nomeServico = a.servico || '';
        return (nomePet + nomeDono + nomeServico).toLowerCase().includes(busca);
    }).sort((a, b) => {
        const dhA = (a.data || '') + (a.hora || '');
        const dhB = (b.data || '') + (b.hora || '');
        return ordem === 'desc' ? dhB.localeCompare(dhA) : dhA.localeCompare(dhB);
    });

    const el = document.getElementById('lista-retirada');
    if (!el)
        return;

    if (!lista.length) {
        el.innerHTML = `<div class="empty-state"><i class="fas fa-home" style="color:#5ac75a; font-size: 2rem; margin-bottom: 10px;"></i><p>Nenhum pet aguardando o dono no momento.</p></div>`;
        return;
    }

    el.innerHTML = lista.map(a => {
        const temPacote = verificarPacoteValido(a.dono, a.pet, a.servico);
        const statusPag = temPacote ? 'Pago' : (a.status_pagamento || 'Pendente');
        const formaPag = temPacote ? 'Pacote' : (a.formaPag || a.forma_pagamento || '');
        const valorExibicao = temPacote ? '0,00' : (typeof formatarValorTela === 'function' ? formatarValorTela(a.valor) : (a.valor || ''));

        return `
            <div class="agenda-card" style="border-left: 5px solid #6f42c1;">
                <div class="ac-header">
                    <div>
                        <div class="ac-pet"><i class="fas fa-paw" style="color:#17a2b8;margin-right:6px;font-size:.8rem"></i>${a.pet} <small style="color:#888;font-weight:400">(${a.tipo}${a.raca ? ' · ' + a.raca : ''}${a.porte ? ' · Porte ' + a.porte : ''})</small></div>
                        <div class="ac-dono">${a.dono} · <a href="https://wa.me/55${cleanTel(a.contato)}" target="_blank" style="color:#25d366"><i class="fab fa-whatsapp"></i> ${a.contato}</a></div>
                    </div>
                    <div style="text-align:right">
                        <span class="badge" style="background-color: rgba(13,110,253,0.12); color: #0d6efd; border: 1px solid rgba(13,110,253,0.3); font-weight: 600;">Aguardando Dono</span>
                        ${temPacote ? `<div style="margin-top:4px;"><span class="badge" style="background-color: rgba(133, 100, 4, 0.15); color: #d39e00; border: 1px solid #ffeeba; font-size: 0.7rem; padding: 3px 8px; border-radius: 12px;"><i class="fas fa-box-open"></i> Pacote Ativo</span></div>` : ''}
                    </div>
                </div>

                <div style="margin-bottom:10px">
                    <strong>Serviço:</strong> <span class="badge badge-amarelo">${a.servico}</span>
                </div>

                <div class="ac-grid" style="background: rgba(0,0,0,0.02); padding: 15px; border-radius: 6px; border: 1px solid #eee; margin-bottom: 15px;">
                    <div class="ag-field"><label>Valor (R$)</label>
                        <input type="text" class="inp-valor" value="${valorExibicao}" placeholder="0,00"
                            ${temPacote ? 'readonly style="background-color: #f2ece0; border-color: #e6ddc8; cursor: not-allowed; color: #6c6252; font-weight: bold;"' : 'oninput="if(typeof aplicarMascaraMoeda === \'function\') aplicarMascaraMoeda(this)"'}/>
                    </div>

                    <div class="ag-field"><label>Forma de Pagamento</label>
                     <select class="sel-forma" ${temPacote ? 'style="background-color: #f2ece0; border-color: #e6ddc8; pointer-events: none; color: #6c6252; font-weight: bold;"' : ''}>
                        <option value="" ${!formaPag ? 'selected' : ''}>— Selecionar —</option>
                        ${['Pix', 'Dinheiro', 'Cartão de Crédito', 'Cartão de Débito'].map(p => `<option value="${p}" ${formaPag === p ? 'selected' : ''}>${p}</option>`).join('')}
                        <option value="Pacote" ${formaPag === 'Pacote' ? 'selected' : ''}>Desconto de Pacote</option>
                      </select>
                    </div>

                    <div class="ag-field"><label>Status Pagamento</label>
                     <select class="sel-status" ${temPacote ? 'style="background-color: #f2ece0; border-color: #e6ddc8; pointer-events: none; color: #6c6252; font-weight: bold;"' : ''}>
                        <option value="Pendente" ${statusPag === 'Pendente' ? 'selected' : ''}>Pendente</option>
                        <option value="Pago" ${statusPag === 'Pago' ? 'selected' : ''}>Pago</option>
                      </select>
                    </div>
                </div>

                ${a.obs ? `<div style="font-size:.85rem;color:#888;margin-bottom:15px; background: #f9f9f9; padding: 8px; border-radius: 4px;"><i class="fas fa-info-circle" style="color:#C9A96E;margin-right:5px"></i>${a.obs}</div>` : ''}

                <div class="ac-footer" style="display: flex; justify-content: flex-end;">
                    <button class="btn-concluir" onclick="finalizarRetirada(${a.id}, this)" style="background-color: #28a745; color: #fff; padding: 8px 16px; border-radius: 6px; border: none; font-weight: 600; cursor: pointer;">
                        <i class="fas fa-flag-checkered"></i> Entregar Pet (Finalizar)
                    </button>
                </div>
            </div>`;
    }).join('');
}

function renderServicos() {
    const lista = document.getElementById('lista-servicos');
    if (!lista)
        return;

    if (servicosCadastrados.length === 0) {
        lista.innerHTML = '<div class="empty-state"><i class="fas fa-cut"></i><p>Nenhum serviço cadastrado ainda.</p></div>';
        return;
    }

    lista.innerHTML = servicosCadastrados.map(s => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border: 1px solid #252525; border-left: 4px solid #C9A96E; border-radius: 8px; background: #111;">
            <div>
                <strong style="color: #eee; display: block; font-size: 1rem; margin-bottom: 4px;">${s.nome}</strong>
                    <span style="font-size: 0.8rem; color: #888;">
                        <i class="fas fa-dollar-sign" style="color: #C9A96E; margin-right: 4px;"></i> 
                        R$ ${parseFloat(s.valor || 0).toFixed(2).replace('.', ',')}
                    </span>
                </div>
            <div style="display: flex; gap: 8px;">
                <button onclick="abrirModalServico(${s.id})" class="btn-sm-primary" title="Editar"><i class="fas fa-edit"></i></button>
                <button onclick="excluirServico(${s.id}, this)" class="btn-danger-sm" title="Excluir"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

function renderHorarios() {
    const grid = document.getElementById('grid-horarios');
    if (!grid)
        return;

    grid.innerHTML = horariosSemana.map((h, index) => `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px; background: ${h.aberto ? '#f8f9fa' : '#ffeeba'}; border: 1px solid #ddd; border-radius: 6px; transition: 0.3s;">
            <div style="width: 120px; font-weight: 600; color: ${h.aberto ? '#333' : '#888'};">
                <input type="checkbox" id="dia-${index}" ${h.aberto ? 'checked' : ''} onchange="toggleDia(${index}, this.checked)" style="margin-right: 5px; accent-color: #17a2b8; cursor: pointer;">
                <label for="dia-${index}" style="cursor: pointer;">${h.nomeDia}</label>
            </div>
            
            <div style="display: flex; gap: 10px; opacity: ${h.aberto ? '1' : '0.4'}; pointer-events: ${h.aberto ? 'auto' : 'none'}; transition: 0.3s;">
                <input type="time" value="${h.horaAbertura || ''}" onchange="atualizarHora(${index}, 'abre', this.value)" style="padding: 5px; border: 1px solid #ccc; border-radius: 4px; outline: none; background: #fff; color: #333;">
                <span style="line-height: 28px; color: #333;">às</span>
                <input type="time" value="${h.horaFechamento || ''}" onchange="atualizarHora(${index}, 'fecha', this.value)" style="padding: 5px; border: 1px solid #ccc; border-radius: 4px; outline: none; background: #fff; color: #333;">
            </div>
        </div>
    `).join('');
}

function renderConfiguracoes() {
    navConfig('servicos');
}

function navConfig(aba) {
    ['servicos', 'horarios', 'pacotes', 'fornecedores'].forEach(a => {
        document.getElementById('conf-' + a).style.display = 'none';
        document.getElementById('btn-conf-' + a).classList.remove('active');
    });

    document.getElementById('conf-' + aba).style.display = 'block';
    document.getElementById('btn-conf-' + aba).classList.add('active');

    if (aba === 'servicos')
        carregarServicosDoBanco();
    if (aba === 'horarios')
        carregarHorariosDoBanco();
    if (aba === 'pacotes') {
        carregarPacotesAdmin();
        carregarServicosNoSelect();
    }
    if (aba === 'fornecedores') {
        carregarFornecedoresConfig();
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    try {
        carregarAgendaDoBanco(false);
        if (isAdm) {
            carregarVendasPacotes();
        }

    } catch (e) {
        console.error('Erro na inicialização do sistema:', e);
    }
});

function sugerirReagendamento(id, contato, dono, pet) {
    const inputData = document.getElementById(`pnd-data-${id}`).value;
    const inputHora = document.getElementById(`pnd-hora-${id}`).value;

    if (!inputData || !inputHora) {
        exibirMensagem('Por favor, preencha uma data e hora para sugerir ao cliente.', 'info');
        return;
    }

    const dataFormatada = inputData.split('-').reverse().join('/');
    const mensagem = `🐾 *Cantinho do Banho*\n\nOlá, *${dono}*! Tudo bem?\n\nTemos disponibilidade para o(a) *${pet}* no dia *${dataFormatada}* às *${inputHora}*.\n\nPodemos confirmar esse horário para você? 😊`;


    if (typeof openWA === 'function') {
        openWA(contato, mensagem);
    } else {
        window.open(`https://wa.me/55${cleanTel(contato)}?text=${encodeURIComponent(mensagem)}`, '_blank');
    }
}

function verificarDisponibilidade(id) {
    const inputData = document.getElementById(`pnd-data-${id}`);
    const inputHora = document.getElementById(`pnd-hora-${id}`);
    const elDisp = document.getElementById(`pnd-disp-${id}`);

    // O seu botão no renderPendentes tem a classe .btn-confirmar-pend, 
    // mas não tinha um ID específico. Sugiro adicionar o ID no HTML ou buscar pela classe:
    const btnConfirmar = document.querySelector(`.pendente-card:has(#pnd-data-${id}) .btn-confirmar-pend`);

    if (!elDisp || !inputData || !inputHora)
        return;

    const dataSelecionada = inputData.value;
    const horaPedida = (inputHora.value || '').substring(0, 5);

    if (!dataSelecionada || !horaPedida) {
        elDisp.innerHTML = '';
        if (btnConfirmar)
            btnConfirmar.disabled = true;
        return;
    }

    const agora = new Date();
    const hojeIso = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
    const horaAtual = String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');

    const limitePorHorario = typeof limitePorHorarioGlobal !== 'undefined' ? limitePorHorarioGlobal : 1;

    // Obtém horários de funcionamento (Array com propriedades abertura e fechamento)
    let horasLojaRaw = typeof obterHorariosDoDia === 'function' ? obterHorariosDoDia(dataSelecionada) : [];
    const lojaFechada = horasLojaRaw.length === 0;

    // Validação de intervalo (Aceita minutos quebrados)
    const abertura = horasLojaRaw.abertura || "08:00";
    const fechamento = horasLojaRaw.fechamento || "17:00";
    const foraDoHorario = !lojaFechada && (horaPedida < abertura || horaPedida > fechamento);

    // Contagem de ocupação
    const agendamentosNesteHorario = agenda.filter(ag => {
        let agIso = ag.data;
        if (ag.data && ag.data.includes('/')) {
            const p = ag.data.split('/');
            agIso = `${p[2]}-${p[1]}-${p[0]}`;
        }
        const statusAg = (ag.status || '').trim().toLowerCase();
        return agIso === dataSelecionada &&
                (ag.hora || '').substring(0, 5) === horaPedida &&
                (statusAg === 'confirmado' || statusAg === 'retirada') &&
                ag.id !== id;
    }).length;

    const limiteAtingido = agendamentosNesteHorario >= limitePorHorario;
    const isDataPassada = dataSelecionada < hojeIso;
    const isHoraPassadaHoje = dataSelecionada === hojeIso && horaPedida < horaAtual;

    const isDisponivel = !isDataPassada && !isHoraPassadaHoje && !lojaFechada && !foraDoHorario && !limiteAtingido;

    // Continua bloqueando silenciosamente a confirmação de horários indisponíveis
    // (loja fechada, fora do expediente, limite atingido, data/hora passada), sem exibir o aviso na tela.
    elDisp.innerHTML = '';
    if (btnConfirmar) {
        btnConfirmar.disabled = !isDisponivel;
        btnConfirmar.style.opacity = isDisponivel ? '1' : '0.5';
    }
}

async function confirmarPendente(id) {
    const novaData = document.getElementById(`pnd-data-${id}`)?.value;
    const novaHora = document.getElementById(`pnd-hora-${id}`)?.value;

    const item = pendentes.find(x => x.id === id);
    if (!item)
        return;

    const dataFinal = novaData || item.data;
    const horaFinal = (novaHora || item.hora || '').substring(0, 5);

    const limitePorHorario = limitePorHorarioGlobal;

    const dataFinalIso = dataFinal.includes('/')
            ? dataFinal.split('/').reverse().join('-')
            : dataFinal;

    const agendamentosNesteHorario = agenda.filter(a => {
        let agIso = a.data;
        if (a.data && a.data.includes('/')) {
            const p = a.data.split('/');
            agIso = `${p[2]}-${p[1]}-${p[0]}`;
        }
        const agHora = (a.hora || '').substring(0, 5);
        const horaFinalFmt = (horaFinal || '').substring(0, 5);
        return agIso === dataFinalIso &&
                agHora === horaFinalFmt &&
                (a.status === 'Confirmado') &&
                a.id !== id;
    }).length;

    if (agendamentosNesteHorario >= limitePorHorario) {
        const dataBR = dataFinal.includes('-') ? dataFinal.split('-').reverse().join('/') : dataFinal;
        exibirMensagem(`⚠️ Limite de Horários Atingido!\n\nJá existem ${agendamentosNesteHorario} agendamento(s) confirmado(s) para o dia ${dataBR} às ${horaFinal}.\n\nPor favor, escolha um horário diferente antes de confirmar.`, 'info');
        return;
    }

    try {
        const params = new URLSearchParams();
        params.append('id', id);
        params.append('status', 'Confirmado');
        if (novaData)
            params.append('data', novaData);
        if (novaHora)
            params.append('hora', novaHora);

        const resposta = await fetch('../api/agendamentos/confirmar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            const dados = await resposta.json();

            await carregarAgendaDoBanco(true);

            if (dados.linkWhatsApp) {
                window.open(dados.linkWhatsApp, '_blank');

            } else {
                exibirMensagem("Agendamento confirmado com sucesso!", 'success');
            }
        } else {
            const errorData = await resposta.json().catch(() => ({}));
            throw new Error(errorData.erro || "Erro ao confirmar no banco de dados.");
        }
    } catch (erro) {
        console.error("Erro:", erro);
        exibirMensagem("Falha de comunicação com o servidor.", 'error');
    }
}

async function excluirPendente(id) {
    const item = pendentes.find(a => a.id === id);

    const confirmado = await exibirConfirmacao('Tem certeza que deseja remover este agendamento permanentemente? O cliente será notificado.');

    if (!confirmado) {
        return; // Sai da função se o usuário clicou em "Cancelar"
    }

    try {
        const params = new URLSearchParams();
        params.append('id', id);

        const resposta = await fetch('../api/agendamentos/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            await carregarAgendaDoBanco(true);

            if (item && item.contato) {
                const msg = `🐾 *Cantinho do Banho*\n\nOlá, *${item.dono || 'tutor(a)'}*!\n\nAgradecemos imensamente por pensar em nós para cuidar do(a) *${item.pet || 'seu pet'}*. Analisamos sua solicitação com muito carinho, mas, infelizmente, no momento *não temos vaga disponível* para o horário indicado.\n\nFicaremos muito felizes em recebê-los em uma próxima oportunidade — é só nos chamar novamente para verificarmos uma nova data. 🐶🛁\n\nAtenciosamente,\nEquipe Cantinho do Banho.`;

                if (typeof openWA === 'function')
                    openWA(item.contato, msg);
                else
                    window.open(`https://wa.me/55${cleanTel(item.contato)}?text=${encodeURIComponent(msg)}`, '_blank');
            }
        } else {
            exibirMensagem("Erro ao excluir do banco de dados.", 'error');
        }
    } catch (erro) {
        console.error("Erro:", erro);
        exibirMensagem("Falha de comunicação com o servidor.", 'error');
    }
}

async function salvarAgendaManual(id, btn) {
    const card = btn.closest('.agenda-card');
    if (!card)
        return;

    const originalHTML = btn.innerHTML;
    const originalBg = btn.style.backgroundColor;
    const originalColor = btn.style.color;

    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Aguarde...';
    btn.disabled = true;
    btn.style.opacity = '0.7';

    try {
        const entrada_pet = card.querySelector('.inp-entrada')?.value || '';
        const saida_pet = card.querySelector('.inp-saida')?.value || '';
        const obs = card.querySelector('.txt-obs')?.value || '';

        const params = new URLSearchParams();
        params.append('id', id);
        params.append('entrada_pet', entrada_pet);
        params.append('saida_pet', saida_pet);
        params.append('obs', obs);

        const resposta = await fetch('../api/agendamentos/atualizar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            btn.innerHTML = '<i class="fas fa-check"></i> Salvo!';
            btn.style.backgroundColor = '#5ac75a';
            btn.style.color = '#fff';
            btn.style.opacity = '1';

            carregarAgendaDoBanco(true);

            setTimeout(() => {
                btn.innerHTML = originalHTML;
                btn.disabled = false;
                btn.style.backgroundColor = originalBg;
                btn.style.color = originalColor;
            }, 3000);

        } else {
            throw new Error('Falha no servidor');
        }
    } catch (erro) {
        console.error("Erro:", erro);
        exibirMensagem("Erro: ", 'error');
        btn.innerHTML = originalHTML;
        btn.disabled = false;
        btn.style.opacity = '1';
    }

}

async function concluirAtendimento(id, btn) {
    const item = agenda.find(a => a.id === id);
    if (!item)
        return;

    const card = btn.closest('.agenda-card');
    const entrada = card.querySelector('.inp-entrada').value;
    const saida = card.querySelector('.inp-saida').value;
    const obs = card.querySelector('.txt-obs').value;

    if (!entrada || !saida) {
        exibirMensagem("⚠️ Erro: Os horários de Entrada e Saída do pet são obrigatórios.", 'error');
        if (!entrada)
            card.querySelector('.inp-entrada').focus();
        else
            card.querySelector('.inp-saida').focus();
        return;
    }

    const confirmado = await exibirConfirmacao(`O serviço de ${item.pet} foi finalizado? O cliente será notificado para retirar o pet.`);

    if (!confirmado) {
        return;
    }

    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A processar...';
    btn.disabled = true;
    btn.style.opacity = '0.7';

    try {
        const params = new URLSearchParams();
        params.append('id', id);
        params.append('status', 'Retirada');
        params.append('entrada_pet', entrada);
        params.append('saida_pet', saida);
        params.append('obs', obs);

        const resposta = await fetch('../api/agendamentos/concluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            await carregarAgendaDoBanco(true);
            await listarClientesBD();

            // Redireciona a tela para a aba de Retirada
            if (typeof navigateTo === 'function')
                navigateTo('retirada');

            // Manda o WhatsApp avisando o dono!
            const msg = `🐾 *Cantinho do Banho*\n\nOlá, *${item.dono}*!\nO banho do(a) *${item.pet}* terminou! Ele(a) está prontinho(a), cheiroso(a) e aguardando você. 😊\n\nVenha buscar quando puder! 🏠`;
            if (typeof openWA === 'function')
                openWA(item.contato, msg);

        } else {
            exibirMensagem("Erro ao concluir o serviço.", 'error');
            btn.innerHTML = originalHTML;
            btn.disabled = false;
            btn.style.opacity = '1';
        }
    } catch (erro) {
        console.error("Erro:", erro);
        exibirMensagem("Erro: ", 'error');
        btn.innerHTML = originalHTML;
        btn.disabled = false;
        btn.style.opacity = '1';
    }
}

async function listarFuncionariosDoBanco(isAdm = false) {
    try {
        let urlDaApi = '../api/funcionarios/listar';

        if (isAdm) {
            urlDaApi = '../api/funcionarios/listar-adm';
        }

        const resposta = await fetch(urlDaApi);

        if (!resposta.ok) {
            throw new Error("Erro ao buscar funcionários do banco");
        }

        funcionarios = await resposta.json();

        populateFuncSelects();

        console.log("Funcionários carregados com sucesso!", funcionarios.length);

    } catch (erro) {
        console.error("Erro ao carregar funcionários:", erro);
}
}

async function finalizarRetirada(id, btn) {
    const item = retirada.find(a => a.id === id);
    if (!item)
        return;

    const card = btn.closest('.agenda-card');
    const valorRaw = card.querySelector('.inp-valor').value;
    const forma = card.querySelector('.sel-forma').value;
    const status = card.querySelector('.sel-status').value;

    if (!forma) {
        exibirMensagem("⚠️ Erro: Selecione a Forma de Pagamento.", 'error');
        card.querySelector('.sel-forma').focus();
        return;
    }

    if (forma === "Pacote") {
        const clienteObj = listaClientes.find(c => c.nome === item.dono);
        const nomePetItem = (item.pet || '').trim().toLowerCase();
        const temSaldoParaOServico = clienteObj?.pacotes
            ?.filter(p => !nomePetItem || (p.petNome || '').trim().toLowerCase() === nomePetItem)
            ?.some(p =>
                (p.servicos || []).some(sv =>
                    (sv.servicoNome || '').trim().toLowerCase() === item.servico.trim().toLowerCase() &&
                            sv.sessoesRestantes > 0
                )
            );

        if (!temSaldoParaOServico) {
            exibirMensagem(`❌ Erro: O cliente ${item.dono} não possui pacote de "${item.servico}" com saldo disponível. Selecione outra forma de pagamento.`, 'error');
            card.querySelector('.sel-forma').focus();
            return;
        }
    } else if (!valorRaw || valorRaw === "0,00" || valorRaw === "") {
        exibirMensagem("⚠️ Erro: O Valor Cobrado não pode ser zero ou vazio para pagamentos normais.", 'error');
        card.querySelector('.inp-valor').focus();
        return;
    }

    if (status !== "Pago") {
        exibirMensagem("⛔ Bloqueio: Não é possível entregar o pet com pagamento 'Pendente'. Altere para 'Pago' após receber do cliente.", 'error');
        card.querySelector('.sel-status').focus();
        return;
    }

    const resumoEntrega = forma === 'Pacote'
            ? `Forma: <strong>Desconto de Pacote</strong>`
            : `Valor: <strong>R$ ${valorRaw}</strong> · Forma: <strong>${forma}</strong>`;
    const confirmouEntrega = await exibirConfirmacao(
            `Confirmar a entrega de <strong>${item.pet}</strong> para <strong>${item.dono || 'o tutor'}</strong>?<br><span style="font-size: 0.95rem; opacity: 0.85;">${resumoEntrega}<br>O agendamento será arquivado no histórico.</span>`,
            {
                titulo: 'Confirmar Entrega do Pet',
                icone: 'fa-paw',
                textoConfirmar: 'Confirmar Entrega',
                corConfirmar: '#28a745'
            }
    );
    if (!confirmouEntrega)
        return;

    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A arquivar...';
    btn.disabled = true;

    try {
        const params = new URLSearchParams();
        params.append('id', id);
        params.append('status', 'Concluido');
        params.append('valor', valorRaw);
        params.append('formaPag', forma);
        params.append('statusPag', status);

        const resposta = await fetch('../api/agendamentos/concluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            await carregarAgendaDoBanco(true);
            await listarClientesBD();
        } else {
            throw new Error('Falha no servidor');
        }
    } catch (erro) {
        console.error("Erro:", erro);
        exibirMensagem("Erro ao arquivar o agendamento. Tente novamente.", 'error');
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

function formatarValorTela(valor) {
    if (!valor || isNaN(valor))
        return '';
    let v = parseFloat(valor).toFixed(2);
    return v.replace('.', ',').replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.');
}

function aplicarMascaraMoeda(input) {
    let v = input.value.replace(/\D/g, ''); // Remove tudo que não for número
    if (!v) {
        input.value = '';
        return;
    }
    v = (parseInt(v) / 100).toFixed(2) + ''; // Divide por 100 para criar os centavos
    v = v.replace('.', ','); // Troca o ponto da casa decimal por vírgula
    v = v.replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.'); // Coloca os pontos de milhar
    input.value = v;
}

// =====================================================================
// MÓDULO DE RELATÓRIOS EM PDF: COMPROVANTE DE AGENDAMENTO
// =====================================================================

function gerarComprovanteAgendamento(idAgendamento) {
    const todosServicos = (typeof historico !== 'undefined' && typeof agenda !== 'undefined') ? [...historico, ...agenda] : [];

    const agendamento = todosServicos.find(a => String(a.id) === String(idAgendamento));

    if (!agendamento) {
        exibirMensagem("Agendamento não encontrado para gerar o PDF.", 'info');
        return;
    }

    // 2. Formatação dos Dados
    let dataLimpa = agendamento.data || agendamento.concluidoEm || '';
    if (dataLimpa.includes('T'))
        dataLimpa = dataLimpa.split('T')[0];
    const dataFmt = typeof fd === 'function' ? fd(dataLimpa) : dataLimpa.split('-').reverse().join('/');

    const horaFmt = agendamento.hora ? agendamento.hora.substring(0, 5) : '--:--';
    const horaEntrada = agendamento.entrada_pet ? agendamento.entrada_pet.substring(0, 5) : '--:--';
    const horaSaida = agendamento.saida_pet ? agendamento.saida_pet.substring(0, 5) : '--:--';

    let valorFloat = parseFloat(String(agendamento.valor || agendamento.preco || agendamento.total || 0).replace(',', '.'));
    const statusReal = (agendamento.statusPag || agendamento.status_pagamento || agendamento.status || 'Pendente').toUpperCase();

    const isPacote = agendamento.vendaPacote || agendamento.pacoteNome || agendamento.pacoteId || agendamento.pacote ||
            (agendamento.formaPagamento && String(agendamento.formaPagamento).toLowerCase().includes('pacote')) ||
            (agendamento.formaPag && String(agendamento.formaPag).toLowerCase().includes('pacote')) ||
            (valorFloat === 0 && (statusReal === 'PAGO' || statusReal === 'CONCLUÍDO' || statusReal === 'CONCLUIDO'));

    const valorExibicao = isPacote ? 'Pago via Pacote' : `R$ ${valorFloat.toFixed(2).replace('.', ',')}`;
    const func = agendamento.funcionario && String(agendamento.funcionario) !== 'null' ? agendamento.funcionario : 'Não atribuído';
    const obs = agendamento.obs && agendamento.obs.trim() !== '' ? agendamento.obs : 'Nenhuma observação registrada.';

    let formaPagExibicao = '';
    if (isPacote) {
        const nomeDoPacote = agendamento.pacoteNome || agendamento.pacote || 'Pacote Promocional';
        const sessaoUtilizada = agendamento.sessaoUtilizada || agendamento.sessao || '?';

        let dataCompra = agendamento.dataVenda || agendamento.dataCompra || agendamento.dataVendaPacote || '';
        if (dataCompra.includes('T'))
            dataCompra = dataCompra.split('T')[0];
        let dataCompraFmt = dataCompra ? (typeof fd === 'function' ? fd(dataCompra) : dataCompra.split('-').reverse().join('/')) : 'Não identificada';

        formaPagExibicao = `
            Pacote: ${nomeDoPacote}<br>
            <span style="font-size: 11px; color: #666; font-weight: normal; margin-top: 4px; display: inline-block;">
                <i class="far fa-calendar-alt"></i> Aquisição: ${dataCompraFmt} <br>
                <i class="fas fa-check-circle" style="color: #17a2b8; margin-top: 2px;"></i> Sessão Utilizada: ${sessaoUtilizada}
            </span>
        `;
    } else {
        const formaOriginal = agendamento.formaPag || agendamento.formaPagamento || 'Não informada';
        formaPagExibicao = formaOriginal.replace('_', ' ');
    }

    let body = `
        <div class="ph">
            <div class="pt">🐾 Cantinho do Banho</div>
            <div class="ps">Comprovante de Atendimento · #${agendamento.id || 'S/N'}</div>
        </div>
        
        <div style="background:#f8f6f2; border-radius:7px; padding:16px; margin-bottom:20px; border:1px solid #e8e0d0;">
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <tr>
                    <td style="padding: 6px 0; border-bottom: 1px dashed #ddd; width: 50%;">
                        <strong style="color: #555;">Tutor:</strong> <br>
                        <span style="font-size: 15px; color: #111; font-weight: bold;">${agendamento.dono || agendamento.cliente || 'Consumidor'}</span>
                    </td>
                    <td style="padding: 6px 0; border-bottom: 1px dashed #ddd; width: 50%;">
                        <strong style="color: #555;">Pet:</strong> <br>
                        <span style="font-size: 15px; color: #C9A96E; font-weight: bold;">🐾 ${agendamento.pet || 'Não informado'}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 10px 0 6px 0; border-bottom: 1px dashed #ddd; width: 50%;">
                        <strong style="color: #555;">Data do Agendamento:</strong> <br>
                        ${dataFmt} às ${horaFmt}
                    </td>
                    <td style="padding: 10px 0 6px 0; border-bottom: 1px dashed #ddd; width: 50%;">
                        <strong style="color: #555;">Profissional:</strong> <br>
                        ${func}
                    </td>
                </tr>
                <tr>
                    <td style="padding: 10px 0 0 0; width: 50%;">
                        <strong style="color: #555;"><i class="fas fa-sign-in-alt" style="color: #C9A96E;"></i> Entrada Real do Pet:</strong> <br>
                        <strong style="color: #111;">${horaEntrada}</strong>
                    </td>
                    <td style="padding: 10px 0 0 0; width: 50%;">
                        <strong style="color: #555;"><i class="fas fa-sign-out-alt" style="color: #28a745;"></i> Saída Real do Pet:</strong> <br>
                        <strong style="color: #111;">${horaSaida}</strong>
                    </td>
                </tr>
            </table>
        </div>

        <div class="sec">Detalhes do Serviço</div>
        
        <table style="margin-bottom: 15px;">
            <thead>
                <tr>
                    <th>Descrição do Serviço</th>
                    <th style="text-align: right;">Valor</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td style="padding: 12px 8px;">
                        <strong style="font-size: 14px;">${agendamento.servico || 'Serviço Geral'}</strong>
                    </td>
                    <td style="text-align: right; padding: 12px 8px; font-weight: bold; font-size: 14px;">
                        ${valorExibicao}
                    </td>
                </tr>
            </tbody>
        </table>

        <div style="margin-bottom: 20px; background: #fff8e6; border: 1px solid #ffeeba; padding: 12px; border-radius: 6px;">
            <strong style="font-size: 11px; color: #7a5a00; text-transform: uppercase;">Observações do Agendamento:</strong>
            <p style="font-size: 12.5px; color: #555; margin-top: 4px; margin-bottom: 0;">${obs}</p>
        </div>

        <div style="background: #fafaf8; padding: 15px; border-radius: 6px; border: 1px solid #eee; display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
                <span style="display: block; font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Forma de Pagamento</span>
                <strong style="color: #333; font-size: 13px;">${formaPagExibicao}</strong>
            </div>
            <div style="text-align: right;">
                <span style="display: block; font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Status</span>
                <span class="${(statusReal === 'PAGO' || statusReal === 'CONCLUÍDO') ? 'bv' : 'ba'}" style="font-size: 12px; display: inline-block;">${statusReal}</span>
            </div>
        </div>
        
        <div style="margin-top: 40px; text-align: center; color: #888; font-size: 11px; border-top: 1px solid #eee; padding-top: 15px;">
            Documento gerado em ${new Date().toLocaleString('pt-BR')} <br>
            <strong>🐾 Cantinho do Banho</strong> - Agradecemos a preferência!
        </div>
    `;

    if (typeof pdfWin === 'function') {
        pdfWin('Comprovante_Servico_' + agendamento.id, body);
    } else {
        exibirMensagem("Função de PDF não encontrada.", 'info');
    }
}

// ==========================================
// VALIDADOR GLOBAL DE PACOTES
// ==========================================

function verificarPacoteValido(nomeDono, nomePetOuServico, nomeServicoAgendado) {
    // Aceita tanto a assinatura antiga (nomeDono, servico) quanto a nova
    // (nomeDono, nomePet, servico) — pacotes agora pertencem a um pet específico.
    let nomePet = null;
    let nomeServico = nomeServicoAgendado;
    if (nomeServicoAgendado === undefined) {
        nomeServico = nomePetOuServico;
    } else {
        nomePet = nomePetOuServico;
    }

    // 1. Acha o cliente na base global
    const cli = listaClientes.find(c => c.nome === nomeDono);

    // 2. Se não achou o cliente, ou se ele não possui o array de pacotes, retorna falso
    if (!cli || !cli.pacotes || cli.pacotes.length === 0) {
        return false;
    }

    const servicoProcurado = (nomeServico || '').trim().toLowerCase();
    const petProcurado = (nomePet || '').trim().toLowerCase();

    // 3. Verifica se ALGUM pacote deste pet cobre o serviço agendado E tem saldo
    const temPacoteValido = cli.pacotes
        .filter(p => !petProcurado || (p.petNome || '').trim().toLowerCase() === petProcurado)
        .some(p =>
            (p.servicos || []).some(sv => {
                const servicoDoPacote = (sv.servicoNome || '').trim().toLowerCase();
                return servicoDoPacote === servicoProcurado && sv.sessoesRestantes > 0;
            })
        );

    return temPacoteValido;
}

// ═══════════════════════════════════════════════════
// NOVOS PEDIDOS
// ═══════════════════════════════════════════════════

async function aceitarPedido(id, btn, dataReal, horaReal, pet) {
    const limitePorHorario = limitePorHorarioGlobal;

// ✅ Normalizar dataReal e truncar horaReal
    const dataRealIso = dataReal.includes('/')
            ? dataReal.split('/').reverse().join('-')
            : dataReal;
    const horaRealFmt = (horaReal || '').substring(0, 5);

    const agendamentosNesteHorario = agenda.filter(ag => {
        let agIso = ag.data;
        if (ag.data && ag.data.includes('/')) {
            const p = ag.data.split('/');
            agIso = `${p[2]}-${p[1]}-${p[0]}`;
        }
        return agIso === dataRealIso &&
                (ag.hora || '').substring(0, 5) === horaRealFmt &&
                (ag.status === 'Confirmado' || ag.status === 'Retirada');
    }).length;

    const dataBR = typeof fd === 'function' ? fd(dataReal) : dataReal;

    if (agendamentosNesteHorario >= limitePorHorario) {
        exibirMensagem(`⚠️ Limite de Horários Atingido!\n\nJá existem ${agendamentosNesteHorario} agendamento(s) confirmado(s) para o dia ${dataBR} às ${horaReal}.\n\nPor favor, clique em "Mover p/ Pendentes" para sugerir um novo horário ao cliente.`, 'info');
        return;
    }

    const confirmado = await exibirConfirmacao(`Deseja CONFIRMAR o agendamento de ${pet} para o dia ${dataBR} às ${horaReal}?`);

    if (!confirmado) {
        return;
    }

    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A aceitar...';
    btn.disabled = true;

    try {
        const params = new URLSearchParams();
        params.append('id', id);
        params.append('status', 'Confirmado');

        const resposta = await fetch('../api/agendamentos/confirmar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            const dados = await resposta.json();

            await carregarAgendaDoBanco(true);

            if (dados.linkWhatsApp) {
                window.open(dados.linkWhatsApp, '_blank');

            } else {
                exibirMensagem("Agendamento confirmado com sucesso!", 'success');
            }

        } else {
            const errorData = await resposta.json().catch(() => ({}));
            throw new Error(errorData.erro || "Falha ao aceitar no servidor");
        }
    } catch (erro) {
        console.error("Erro: ", erro);
        exibirMensagem("Erro ao confirmar o agendamento.", 'error');
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

async function recusarPedido(id, btn) {
    if (!(await exibirConfirmacao('Deseja mover este pedido para a lista de Pendentes para negociação de horário?', {
        titulo: 'Mover para Pendentes',
        icone: 'fa-clock',
        textoConfirmar: 'Mover'
    })))
        return;

    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A mover...';
    btn.disabled = true;

    try {
        const params = new URLSearchParams();
        params.append('id', id);
        params.append('status', 'Pendente');

        const resposta = await fetch('../api/agendamentos/confirmar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            // Recarrega o banco e o pedido vai para a aba de Pendentes!
            await carregarAgendaDoBanco(true);
        } else {
            throw new Error("Falha ao atualizar no servidor");
        }
    } catch (erro) {
        console.error("Error: ", erro);
        exibirMensagem("Erro ao mover o agendamento.", 'error');
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

// ================= CONFIGURAÇÕES: SERVIÇOS =================

async function carregarServicosDoBanco() {
    const lista = document.getElementById('lista-servicos');
    if (lista)
        lista.innerHTML = '<div style="text-align:center; padding: 30px;"><i class="fas fa-spinner fa-spin" style="color:#C9A96E; font-size: 1.5rem;"></i></div>';

    try {
        const resposta = await fetch('../api/servicos/listar');
        if (resposta.ok) {
            servicosCadastrados = await resposta.json();
            renderServicos();
        }
    } catch (erro) {
        console.error("Erro:", erro);
    }
}

async function listarServico() {
    try {
        const response = await fetch('../api/servicos/listar');
        if (response.ok) {
            servicosCadastrados = await response.json();
        }
    } catch (e) {
        console.error("Erro ao carregar estoque:", e);
    }
}

function abrirModalServico(id = null) {
    const modal = document.getElementById('modal-servico');

if (!modal) {
    alert('Modal de serviço não encontrado.');
    return;
}

document.body.appendChild(modal);
modal.classList.remove('hidden');
    const inputId = document.getElementById('id-servico');
    const inputNome = document.getElementById('nome-servico');
    const inputValor = document.getElementById('serv-valor');
    const titulo = document.getElementById('modal-servico-titulo');

    if (id) {
        // Modo Edição: Puxa os dados do array
        const serv = servicosCadastrados.find(s => s.id === id);
        if (serv) {
            inputId.value = serv.id;
            inputNome.value = serv.nome;
            inputValor.value = parseFloat(serv.valor || 0).toFixed(2).replace('.', ',');
            titulo.innerHTML = '<i class="fas fa-edit"></i> Editar Serviço';
        }
    } else {
        // Modo Novo
        inputId.value = '';
        inputNome.value = '';
        inputValor.value = '';
        titulo.innerHTML = '<i class="fas fa-cut"></i> Novo Serviço';
    }

    document.getElementById('modal-servico').classList.remove('hidden');
}

function fecharModalServico() {
    const modal = document.getElementById('modal-servico');

    if (modal) {
        modal.classList.add('hidden');
    }
}
async function salvarServico(e) {
    e.preventDefault();

    const btn = document.getElementById('btn-salvar-servico');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
    btn.disabled = true;

    const id = document.getElementById('id-servico').value;
    const nome = document.getElementById('nome-servico').value;
    const valor = document.getElementById('serv-valor').value;

    const params = new URLSearchParams();
    if (id)
        params.append('id', id); // Só envia o ID se for edição!
    params.append('nome', nome);
    params.append('valor', valor);

    // 🟢 ROTEAMENTO INTELIGENTE: Decide qual Servlet chamar baseado na existência do ID
    const url = id ? '../api/servicos/atualizar' : '../api/servicos/cadastrar';

    try {
        const resposta = await fetch(url, {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            fecharModalServico();
            await carregarServicosDoBanco();
        } else {
            exibirMensagem('Erro ao processar serviço no servidor.', 'error');
        }
    } catch (erro) {
        console.error("Erro:", erro);
        exibirMensagem('Falha de comunicação.', 'error');
    } finally {
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

async function excluirServico(id, btn) {
    if (!(await exibirConfirmacao('Tem certeza que deseja remover este serviço permanentemente?', {
        titulo: 'Excluir Serviço',
        icone: 'fa-trash-alt',
        textoConfirmar: 'Excluir',
        corConfirmar: '#dc3545'
    })))
        return;

    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    btn.disabled = true;

    try {
        const params = new URLSearchParams();
        params.append('id', id);

        const resposta = await fetch('../api/servicos/excluir', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            await carregarServicosDoBanco();
        } else {
            const detalhe = await resposta.text();
            exibirMensagem(detalhe || "Erro ao excluir serviço.", 'error');
            btn.innerHTML = originalHTML;
            btn.disabled = false;
        }
    } catch (erro) {
        console.error("Erro:", erro);
        exibirMensagem('Falha de comunicação.', 'error');
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}


// ================= CONFIGURAÇÕES: HORÁRIOS =================

async function carregarHorariosDoBanco() {
    const grid = document.getElementById('grid-horarios');
    if (grid)
        grid.innerHTML = '<div style="text-align:center; padding: 20px;"><i class="fas fa-spinner fa-spin" style="color:#17a2b8; font-size: 1.5rem;"></i></div>';

    try {
        const resposta = await fetch('../api/horarios/listar');
        if (resposta.ok) {
            horariosSemana = await resposta.json();
            renderHorarios();
        }
    } catch (erro) {
        console.error("Erro ao carregar horários:", erro);
    }
}

async function listarHorariosDoBanco() {
    try {
        const resHorarios = await fetch('../api/horarios/listar');
        if (resHorarios.ok) {
            horariosSemana = await resHorarios.json();
        }
    } catch (erro) {
        console.error("Falha ao buscar horários para a agenda:", erro);
    }
}

function toggleDia(index, isOpen) {
    horariosSemana[index].aberto = isOpen;
    renderHorarios();
}

function atualizarHora(index, tipo, valor) {
    if (tipo === 'abre')
        horariosSemana[index].horaAbertura = valor;
    if (tipo === 'fecha')
        horariosSemana[index].horaFechamento = valor;
}

async function salvarHorariosFuncionamento(btn) {
    const originalHTML = btn.innerHTML;
    const originalBg = btn.style.background;

    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A guardar...';
    btn.disabled = true;

    const params = new URLSearchParams();
    horariosSemana.forEach(h => {
        params.append('dia_' + h.diaDaSemana + '_aberto', h.aberto);
        params.append('dia_' + h.diaDaSemana + '_abre', h.horaAbertura || '00:00');
        params.append('dia_' + h.diaDaSemana + '_fecha', h.horaFechamento || '00:00');
    });

    try {
        const resposta = await fetch('../api/horarios/atualizar', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: params
        });

        if (resposta.ok) {
            btn.innerHTML = '<i class="fas fa-check"></i> Salvo com sucesso!';
            btn.style.background = '#28a745';

            setTimeout(() => {
                btn.innerHTML = originalHTML;
                btn.style.background = originalBg;
                btn.disabled = false;
            }, 2000);
        } else {
            throw new Error("Falha no servidor");
        }
    } catch (erro) {
        console.error("Erro: ", erro);
        exibirMensagem('Falha ao salvar horários.', 'error');
        btn.innerHTML = originalHTML;
        btn.disabled = false;
    }
}

function obterHorariosDoDia(dataIso) {
    if (!horariosSemana || horariosSemana.length === 0) {
        return ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
    }

    const dataObj = new Date(dataIso + 'T12:00:00');
    const diaJS = dataObj.getDay();
    const nomesDias = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    const nomeDiaCerto = nomesDias[diaJS];

    let configDia = horariosSemana.find(h =>
        (h.nomeDia && h.nomeDia.toLowerCase().includes(nomeDiaCerto.toLowerCase().substring(0, 3))) ||
                String(h.diaDaSemana) === String(diaJS === 0 ? 7 : diaJS)
    );

    let horas = [];
    if (configDia && (configDia.aberto === true || String(configDia.aberto).toLowerCase() === 'true')) {
        const abertura = configDia.horaAbertura || '08:00';
        const fechamento = configDia.horaFechamento || '17:00';

        const startH = parseInt(abertura.split(':')[0]);
        const endH = parseInt(fechamento.split(':')[0]);

        for (let i = startH; i <= endH; i++) {
            horas.push(i.toString().padStart(2, '0') + ':00');
        }

        horas.abertura = abertura;
        horas.fechamento = fechamento;
    }
    return horas;
}

function buscarProximosHorariosLivres(dataInicialIso, qtdDesejada) {
    let encontrados = [];

    const agora = new Date();
    const hojeIso = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
    const horaAtual = String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');

    let dataDeBusca = dataInicialIso < hojeIso ? hojeIso : dataInicialIso;
    let dataAtualObj = new Date(dataDeBusca + 'T12:00:00');

    for (let diaOff = 0; diaOff < 23; diaOff++) {
        if (encontrados.length >= qtdDesejada)
            break;

        const iterDate = new Date(dataAtualObj.getTime() + (diaOff * 86400000));
        const iterIso = `${iterDate.getFullYear()}-${String(iterDate.getMonth() + 1).padStart(2, '0')}-${String(iterDate.getDate()).padStart(2, '0')}`;

        let horasDia = obterHorariosDoDia(iterIso);

        if (iterIso === hojeIso) {
            horasDia = horasDia.filter(h => h > horaAtual);
        }

        const ocupados = agenda.filter(ag => {
            let agIso = ag.data;
            if (ag.data && ag.data.includes('/')) {
                const p = ag.data.split('/');
                agIso = `${p[2]}-${p[1]}-${p[0]}`;
            }
            return agIso === iterIso;
        }).map(ag => (ag.hora || '').substring(0, 5));

        const livres = horasDia.filter(h => !ocupados.includes(h));

        for (let h of livres) {
            encontrados.push({data: iterIso, hora: h});
            if (encontrados.length >= qtdDesejada)
                break;
        }
    }
    return encontrados;
}
