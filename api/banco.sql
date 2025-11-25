-- Esquema mínimo para o sistema de estoque
-- Ajuste nomes e tipos conforme necessário

CREATE DATABASE IF NOT EXISTS serverON CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE serverON;

-- Tabela de categorias
CREATE TABLE IF NOT EXISTS categoria (
	id_categoria INT AUTO_INCREMENT PRIMARY KEY,
	nome VARCHAR(100) NOT NULL,
	descricao TEXT
);

-- Tabela de funcionários (simplificada)
CREATE TABLE IF NOT EXISTS funcionario (
	id_funcionario INT AUTO_INCREMENT PRIMARY KEY,
	nome VARCHAR(150) NOT NULL,
	email VARCHAR(150)
);

-- Tabela de produtos
CREATE TABLE IF NOT EXISTS produtos (
	id_produto INT AUTO_INCREMENT PRIMARY KEY,
	nome VARCHAR(200) NOT NULL,
	descricao TEXT,
	preco DECIMAL(10,2) DEFAULT 0.00,
	min_estoque INT DEFAULT 0,
	estoque INT DEFAULT 0,
	categoria_fk INT,
	id_funcionario INT,
	imagem VARCHAR(255),
	FOREIGN KEY (categoria_fk) REFERENCES categoria(id_categoria) ON DELETE SET NULL,
	FOREIGN KEY (id_funcionario) REFERENCES funcionario(id_funcionario) ON DELETE SET NULL
);

-- Dados iniciais de exemplo
INSERT INTO categoria (nome, descricao) VALUES
	('Açougue', 'Cortes de carnes e embutidos'),
	('Limpeza', 'Produtos de limpeza doméstica'),
	('Padaria', 'Pães e itens de padaria'),
	('Bebidas', 'Refrigerantes, sucos e bebidas alcoólicas'),
	('Hortifrúti', 'Frutas, verduras e legumes');

INSERT INTO funcionario (nome, email) VALUES
	('Administrador', 'admin@example.com');

INSERT INTO produtos (nome, descricao, preco, min_estoque, estoque, categoria_fk, id_funcionario) VALUES
	('Pão Francês', 'Pacote com 10 unidades', 6.50, 5, 20, (SELECT id_categoria FROM categoria WHERE nome='Padaria' LIMIT 1), 1),
	('Água Mineral 500ml', 'Água natural', 2.50, 10, 50, (SELECT id_categoria FROM categoria WHERE nome='Bebidas' LIMIT 1), 1),
	('Sabão em Pó 1kg', 'Limpeza - várias marcas', 12.00, 5, 15, (SELECT id_categoria FROM categoria WHERE nome='Limpeza' LIMIT 1), 1),
	('Contra-filé 1kg', 'Corte bovino', 35.00, 3, 8, (SELECT id_categoria FROM categoria WHERE nome='Açougue' LIMIT 1), 1);

-- Tabela de vendas (registro de vendas por produto)
CREATE TABLE IF NOT EXISTS vendas (
	id_venda INT AUTO_INCREMENT PRIMARY KEY,
	produto_fk INT NOT NULL,
	quantidade INT NOT NULL DEFAULT 1,
	data_venda DATE DEFAULT (CURRENT_DATE()),
	FOREIGN KEY (produto_fk) REFERENCES produtos(id_produto) ON DELETE CASCADE
);

-- Dados de vendas de exemplo (assumindo produtos já inseridos acima)
INSERT INTO vendas (produto_fk, quantidade, data_venda) VALUES
	((SELECT id_produto FROM produtos WHERE nome='Pão Francês' LIMIT 1), 5, CURDATE()),
	((SELECT id_produto FROM produtos WHERE nome='Água Mineral 500ml' LIMIT 1), 12, CURDATE()),
	((SELECT id_produto FROM produtos WHERE nome='Sabão em Pó 1kg' LIMIT 1), 2, CURDATE()),
	((SELECT id_produto FROM produtos WHERE nome='Contra-filé 1kg' LIMIT 1), 3, CURDATE());

-- Fim do arquivo
