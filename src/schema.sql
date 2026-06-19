-- Esquema de base de datos para Chatbot WS

CREATE TABLE IF NOT EXISTS tiendas (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  ciudad VARCHAR(50) NOT NULL,
  direccion VARCHAR(200) NOT NULL,
  activa BOOLEAN DEFAULT TRUE,
  creada_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vendedores (
  id SERIAL PRIMARY KEY,
  tienda_id INTEGER REFERENCES tiendas(id),
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(200) NOT NULL,
  rol VARCHAR(20) DEFAULT 'vendedor',
  activo BOOLEAN DEFAULT TRUE,
  creado_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  telefono VARCHAR(30) UNIQUE NOT NULL,
  nombre VARCHAR(100),
  ciudad VARCHAR(50),
  creado_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversaciones (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER REFERENCES clientes(id),
  tienda_id INTEGER REFERENCES tiendas(id),
  vendedor_id INTEGER REFERENCES vendedores(id),
  estado VARCHAR(30) DEFAULT 'nuevo',
  creada_en TIMESTAMP DEFAULT NOW(),
  actualizada TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mensajes (
  id SERIAL PRIMARY KEY,
  conv_id INTEGER REFERENCES conversaciones(id),
  direccion VARCHAR(10) NOT NULL,
  tipo VARCHAR(20) DEFAULT 'texto',
  contenido TEXT,
  media_url TEXT,
  twilio_sid VARCHAR(50),
  enviado_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedidos (
  id SERIAL PRIMARY KEY,
  conv_id INTEGER REFERENCES conversaciones(id),
  cliente_id INTEGER REFERENCES clientes(id),
  tienda_id INTEGER REFERENCES tiendas(id),
  descripcion TEXT,
  valor NUMERIC(12,2),
  banco_nombre VARCHAR(100),
  banco_cuenta VARCHAR(50),
  banco_tipo VARCHAR(30),
  comprobante_url TEXT,
  estado VARCHAR(30) DEFAULT 'pendiente',
  guia_envio VARCHAR(50),
  transportadora VARCHAR(50),
  creado_en TIMESTAMP DEFAULT NOW(),
  actualizado_en TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cuentas_bancarias (
  id SERIAL PRIMARY KEY,
  tienda_id INTEGER REFERENCES tiendas(id),
  banco VARCHAR(50) NOT NULL,
  tipo_cuenta VARCHAR(30) NOT NULL,
  numero VARCHAR(30) NOT NULL,
  titular VARCHAR(100) NOT NULL,
  activa BOOLEAN DEFAULT TRUE
);

-- Datos de ejemplo: 6 tiendas (4 en Bogotá, 2 en Cali)

INSERT INTO tiendas (nombre, ciudad, direccion) VALUES
  ('Tienda Centro',     'Bogotá', 'Cra 7 #12-35, Centro'),
  ('Tienda Chapinero',  'Bogotá', 'Calle 53 #13-40, Chapinero'),
  ('Tienda Suba',       'Bogotá', 'Av Suba #115-58, Suba'),
  ('Tienda Kennedy',    'Bogotá', 'Av 1 de Mayo #38A-15, Kennedy'),
  ('Tienda San Fernando','Cali',  'Calle 5 #38-25, San Fernando'),
  ('Tienda Norte Cali', 'Cali',   'Av 6N #23N-45, Granada');

-- Cuentas bancarias de ejemplo para cada tienda

INSERT INTO cuentas_bancarias (tienda_id, banco, tipo_cuenta, numero, titular) VALUES
  (1, 'Bancolombia',         'Ahorros',    '20100012345', 'Retail Colombia SAS'),
  (1, 'Davivienda',          'Corriente',  '00689012345', 'Retail Colombia SAS'),
  (2, 'Bancolombia',         'Ahorros',    '20100054321', 'Retail Colombia SAS'),
  (3, 'Banco de Bogotá',     'Corriente',  '31000098765', 'Retail Colombia SAS'),
  (4, 'Nequi',               'Ahorros',    '3101234567',  'Retail Colombia SAS'),
  (5, 'Banco de Occidente',  'Ahorros',    '41500011111', 'Retail Colombia SAS'),
  (6, 'Bancolombia',         'Ahorros',    '20100099999', 'Retail Colombia SAS');
