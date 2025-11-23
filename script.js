// Frontend glue for estoque/publicar pages - uses API under /api/
const API_BASE = '../api'; // adjust if you place api in another relative path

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
        btn.addEventListener('click', () => loadProdutosPorCategoria(btn.getAttribute('data-id')));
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
    const qs = categoriaId ? '?categoria=' + encodeURIComponent(categoriaId) : '';
    const data = await fetchJson(API_BASE + '/list_produtos.php' + qs);
    const produtos = data.produtos || [];
    const lista = produtos.filter(p => !categoriaId || p.categoria_fk == categoriaId);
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
        <em>${p.descricao || ''}</em>
      </div>
    `).join('');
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
});
