<?php
header('Content-Type: application/json; charset=utf-8');
require 'config.php';

// Aceita JSON { produto_id: int, quantidade: int, data_venda?: 'YYYY-MM-DD' }
$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!$data) {
    // fallback para form-data
    $data = $_POST;
}

$produtoId = isset($data['produto_id']) ? (int)$data['produto_id'] : null;
$quantidade = isset($data['quantidade']) ? (int)$data['quantidade'] : null;
$dataVenda = isset($data['data_venda']) && $data['data_venda'] !== '' ? $data['data_venda'] : date('Y-m-d');

if (empty($produtoId) || empty($quantidade) || $quantidade <= 0) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'produto_id e quantidade (>=1) são obrigatórios']);
    exit;
}

try {
    // Iniciar transação para evitar condições de corrida
    $pdo->beginTransaction();

    // Bloqueia a linha do produto
    $stmt = $pdo->prepare('SELECT estoque FROM produtos WHERE id_produto = :id FOR UPDATE');
    $stmt->execute([':id' => $produtoId]);
    $row = $stmt->fetch();
    if (!$row) {
        $pdo->rollBack();
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Produto não encontrado']);
        exit;
    }

    $estoqueAtual = (int)$row['estoque'];
    if ($quantidade > $estoqueAtual) {
        $pdo->rollBack();
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Estoque insuficiente', 'estoque_atual' => $estoqueAtual]);
        exit;
    }

    // Atualiza estoque
    $stmt = $pdo->prepare('UPDATE produtos SET estoque = estoque - :q WHERE id_produto = :id');
    $stmt->execute([':q' => $quantidade, ':id' => $produtoId]);

    // Insere registro de venda
    $stmt = $pdo->prepare('INSERT INTO vendas (produto_fk, quantidade, data_venda) VALUES (:produto, :q, :data_venda)');
    $stmt->execute([':produto' => $produtoId, ':q' => $quantidade, ':data_venda' => $dataVenda]);
    $idVenda = $pdo->lastInsertId();

    // Calcular novo estoque (usando o estoque anterior já bloqueado)
    $novoEstoque = $estoqueAtual - $quantidade;
    $deleted = false;
    if ($novoEstoque === 0) {
        // tentar excluir o produto; se falhar (FK), apenas manter estoque = 0
        try {
            $stmt = $pdo->prepare('DELETE FROM produtos WHERE id_produto = :id');
            $stmt->execute([':id' => $produtoId]);
            // verificar se linha removida
            if ($stmt->rowCount() > 0) $deleted = true;
        } catch (Exception $ex) {
            // falha ao deletar (possível FK); não propagar, apenas registrar
            $deleted = false;
        }
    }

    // Commit
    $pdo->commit();

    // Se produto não foi deletado, retornar novo estoque consultando a linha
    $novoEstoqueRet = null;
    if (!$deleted) {
        $stmt = $pdo->prepare('SELECT estoque FROM produtos WHERE id_produto = :id');
        $stmt->execute([':id' => $produtoId]);
        $novoRow = $stmt->fetch();
        $novoEstoqueRet = isset($novoRow['estoque']) ? (int)$novoRow['estoque'] : null;
    } else {
        $novoEstoqueRet = 0;
    }

    echo json_encode(['ok' => true, 'id_venda' => $idVenda, 'novo_estoque' => $novoEstoqueRet, 'produto_excluido' => $deleted]);
} catch (Exception $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}

?>
