// Frontend glue for estoque/publicar pages - uses API under /api/
const API_BASE = 'api'; // ajustado: endpoint relativo à raiz do projeto

// Login form (unchanged simple behavior)
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", function(e) {
    e.preventDefault();
    const user = document.getElementById("username").value;
    const pass = document.getElementById("password").value;
    if (user.endsWith("@gmail.com") && pass.trim() !== "") {
      window.location.href = "dashboard.html";
    } else {
      alert("Use um Gmail válido e digite a senha!");
    }
  });
}

// Helper: fetch JSON and return parsed result or throw
async function fetchJson(url, opts) {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error('HTTP '+res.status);
  return res.json();
}

// Populate categories on estoque page and publicar page
async function loadCategorias() {
  try {
    const data = await fetchJson(API_BASE + '/list_categorias.php');
    const cats = data.categorias || [];
    // on estoque page: create buttons dynamically
    const submenu = document.getElementById('submenu-categorias');
    if (submenu) {
      submenu.innerHTML = cats.map(c => `<button type="button" class="categoria-btn" data-id="${c.id_categoria}">${c.nome}</button>`).join(' ');
      submenu.classList.remove('hidden');
      Array.from(submenu.querySelectorAll('.categoria-btn')).forEach(btn => {
        btn.addEventListener('click', () => {
          // suporta data-id (id numérico) ou data-categoria (nome)
          const id = btn.getAttribute('data-id') || btn.getAttribute('data-categoria') || btn.dataset.categoria;
          loadProdutosPorCategoria(id);
        });
      });
    }
    // on publicar page: fill select
    const sel = document.getElementById('categoria-produto');
    if (sel) {
      sel.innerHTML = '<option value="">-- selecione --</option>' + cats.map(c => `<option value="${c.id_categoria}">${c.nome}</option>`).join('');
    }
  } catch (e) {
    console.error(e);
    alert('Erro ao carregar categorias: ' + e.message);
  }
}

// Load all products or by category
async function loadProdutosPorCategoria(categoriaId) {
  try {
    // allow filtering server-side in the future by sending query param
    let produtos = [];
    // se categoriaId parece numérico, pedir filtro ao servidor
    const isNumeric = categoriaId !== undefined && categoriaId !== null && String(categoriaId) !== '' && !isNaN(Number(categoriaId));
    if (isNumeric) {
      const qs = '?categoria=' + encodeURIComponent(categoriaId);
      const data = await fetchJson(API_BASE + '/list_produtos.php' + qs);
      produtos = data.produtos || [];
    } else {
      const data = await fetchJson(API_BASE + '/list_produtos.php');
      produtos = data.produtos || [];
    }

    // Filtrar do lado cliente caso categoriaId seja um nome/string (ex: data-categoria="acougue")
    let lista = produtos;
    if (categoriaId && !isNumeric) {
      const wanted = String(categoriaId).toLowerCase();
      lista = produtos.filter(p => (p.categoria_nome || '').toLowerCase() === wanted || String(p.id_categoria || '').toLowerCase() === wanted);
    }
    const div = document.getElementById('produtos-categoria');
    if (!div) return;
    if (!lista.length) {
      div.innerHTML = '<p>Nenhum produto encontrado.</p>';
      return;
    }
    div.innerHTML = '<h2>Produtos</h2>' + lista.map(p => `
      <div class="produto-item">
        <strong>${p.nome}</strong> (${p.categoria_nome || 'Sem categoria'})<br>
        Preço: R$ ${Number(p.preco).toFixed(2)} — Estoque: ${p.estoque}<br>
        <em>${p.descricao || ''}</em><br>
        <button type="button" class="vender-btn" data-id="${p.id_produto}" style="margin-top:6px; background:#0b3d91;color:#fff;">Vender</button>
      </div>
    `).join('');
    // anexar listeners aos botões de vender
    Array.from(div.querySelectorAll('.vender-btn')).forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        venderProduto(id);
      });
    });
  } catch (e) {
    console.error(e);
    alert('Erro ao carregar produtos: ' + e.message);
  }
}

// Publicar produto (form)
const formCadastro = document.getElementById('form-cadastro-produto');
if (formCadastro) {
  formCadastro.addEventListener('submit', async function(e) {
    e.preventDefault();
    const fd = new FormData(formCadastro);
    const payload = {
      nome: fd.get('nome-produto'),
      descricao: fd.get('descricao-produto'),
      preco: fd.get('preco-produto'),
      min_estoque: fd.get('minimo-produto') || 0,
      estoque: fd.get('quantidade-produto') || 0,
      categoria_fk: fd.get('categoria-produto') || null,
      id_funcionario: fd.get('id-funcionario') || null
    };
    try {
      const res = await fetchJson(API_BASE + '/add_produto.php', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        document.getElementById('mensagem-cadastro').textContent = 'Produto cadastrado com sucesso! ID: ' + res.id_produto;
        formCadastro.reset();
        loadProdutosPorCategoria(null);
      } else {
        alert('Erro: ' + (res.error || 'não foi possível cadastrar'));
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao cadastrar produto: ' + err.message);
    }
  });
}

// Initialize on pages
document.addEventListener('DOMContentLoaded', function() {
  loadCategorias();
  if (document.getElementById('produtos-categoria')) loadProdutosPorCategoria(null);
  // se a página tem canvas para gráfico, carregar dados de vendas e ligar checkbox
  const grafCanvas = document.getElementById('grafico-vendas');
  if (grafCanvas) {
    const cb = document.getElementById('show-all-lojas');
    if (cb) cb.addEventListener('change', () => loadGraficoVendas(cb.checked));
    loadGraficoVendas();
  }
});

// Carrega dados de vendas e desenha um gráfico de barras (usa Chart.js)
async function loadGraficoVendas(showAll) {
  try {
    // se showAll não foi informado, tentar ler do checkbox (se existir)
    if (typeof showAll === 'undefined') {
      const cb = document.getElementById('show-all-lojas');
      showAll = cb ? cb.checked : false;
    }

    const data = await fetchJson(API_BASE + '/list_vendas.php');
    let vendas = data.vendas || [];
    // garantir número e ordenar por maior
    vendas = vendas.map(v => ({ categoria: v.categoria || 'Sem categoria', total_vendas: Number(v.total_vendas) || 0 }))
                   .sort((a, b) => b.total_vendas - a.total_vendas);

    let plotItems = [];
    if (showAll) {
      // mostrar todas as categorias (ordenadas)
      plotItems = vendas;
    } else {
      // Se houver poucas categorias, mostrar todas; caso contrário mostrar top N + "Outros"
      const SHOW_ALL_THRESHOLD = 10;
      let TOP_N = 10;
      if (vendas.length <= SHOW_ALL_THRESHOLD) {
        plotItems = vendas;
      } else {
        const top = vendas.slice(0, TOP_N);
        const others = vendas.slice(TOP_N);
        const othersSum = others.reduce((s, it) => s + (it.total_vendas || 0), 0);
        plotItems = top;
        if (othersSum > 0) plotItems.push({ categoria: 'Outros', total_vendas: othersSum });
      }
    }

    const labels = plotItems.map(v => v.categoria);
    const valores = plotItems.map(v => v.total_vendas);

    const ctx = document.getElementById('grafico-vendas').getContext('2d');
    // destroy existing chart instance if present (simple guard)
    if (window._chartVendas) window._chartVendas.destroy();

    window._chartVendas = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Quantidade vendida',
          data: valores,
          backgroundColor: 'rgba(54, 162, 235, 0.6)'
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: true } },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  } catch (err) {
    console.error('Erro ao carregar gráfico de vendas:', err);
    const el = document.getElementById('grafico-vendas');
    if (el) {
      const parent = el.parentElement;
      if (parent) parent.insertAdjacentHTML('beforeend', '<p style="color:#a00">Falha ao carregar gráfico de vendas.</p>');
    }
  }
}

// Abrir modal de venda para o produto selecionado
function venderProduto(produtoId) {
  const modal = document.getElementById('modal-venda');
  const inputId = document.getElementById('venda-produto-id');
  const inputQt = document.getElementById('venda-quantidade');
  if (!modal || !inputId || !inputQt) {
    // fallback: prompt
    return venderProdutoPromptFallback(produtoId);
  }
  inputId.value = produtoId;
  inputQt.value = 1;
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
}

function venderProdutoPromptFallback(produtoId) {
  const q = prompt('Quantidade a vender?', '1');
  if (q === null) return; // cancelado
  const quantidade = parseInt(q, 10);
  if (isNaN(quantidade) || quantidade <= 0) {
    alert('Quantidade inválida');
    return;
  }
  // use existing path
  (async () => {
    try {
      const res = await fetch(API_BASE + '/add_venda.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ produto_id: Number(produtoId), quantidade: quantidade })
      });
      const json = await res.json();
      if (!res.ok) {
        alert('Erro ao registrar venda: ' + (json.error || res.status));
        return;
      }
      alert('Venda registrada com sucesso. Novo estoque: ' + (json.novo_estoque ?? 'desconhecido'));
      loadProdutosPorCategoria(null);
      if (document.getElementById('grafico-vendas')) loadGraficoVendas();
    } catch (err) {
      console.error('Erro ao chamar add_venda:', err);
      alert('Erro ao registrar venda: ' + err.message);
    }
  })();
}

// Handlers para o modal de venda
document.addEventListener('DOMContentLoaded', function() {
  const formVenda = document.getElementById('form-venda');
  const modal = document.getElementById('modal-venda');
  const btnCancelar = document.getElementById('btn-cancelar-venda');
  if (formVenda) {
    formVenda.addEventListener('submit', async function(e) {
      e.preventDefault();
      const produtoId = Number(document.getElementById('venda-produto-id').value);
      const quantidade = Number(document.getElementById('venda-quantidade').value);
      if (!produtoId || !quantidade || quantidade <= 0) {
        alert('Dados inválidos');
        return;
      }
      try {
        const res = await fetch(API_BASE + '/add_venda.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ produto_id: produtoId, quantidade: quantidade })
        });
        const json = await res.json();
        if (!res.ok) {
          alert('Erro ao registrar venda: ' + (json.error || res.status));
          return;
        }
        // fechar modal
        if (modal) { modal.classList.add('hidden'); modal.style.display = 'none'; }
        alert('Venda registrada com sucesso. Novo estoque: ' + (json.novo_estoque ?? 'desconhecido'));
        // atualizar lista e gráfico
        loadProdutosPorCategoria(null);
        if (document.getElementById('grafico-vendas')) loadGraficoVendas();
      } catch (err) {
        console.error('Erro ao chamar add_venda:', err);
        alert('Erro ao registrar venda: ' + err.message);
      }
    });
  }
  if (btnCancelar) {
    btnCancelar.addEventListener('click', function() {
      if (modal) { modal.classList.add('hidden'); modal.style.display = 'none'; }
    });
  }
});
