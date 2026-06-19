import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';

const API = 'http://localhost:3000';

const TRANSPORTADORAS = [
  'Servientrega',
  'Coordinadora',
  'Interrapidisimo',
  'Deprisa',
  'TCC',
  'Envia',
];

const BADGE_COLORES = {
  nuevo: '#6b7280',
  eligiendo_tienda: '#3b82f6',
  en_atencion: '#f59e0b',
  fotos_recibidas: '#8b5cf6',
  cuenta_enviada: '#ec4899',
  pago_pendiente: '#ef4444',
  pago_confirmado: '#10b981',
  cerrado: '#374151',
};

const estilos = {
  app: { display: 'flex', height: '100vh', fontFamily: 'system-ui, sans-serif', margin: 0 },
  loginWrap: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f3f4f6' },
  loginBox: { background: '#fff', padding: 32, borderRadius: 12, boxShadow: '0 2px 16px rgba(0,0,0,.1)', width: 340 },
  sidebar: { width: 340, background: '#1e293b', color: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  sidebarHeader: { padding: 16, borderBottom: '1px solid #334155' },
  statsRow: { display: 'flex', gap: 8, marginTop: 8 },
  statBadge: { flex: 1, padding: '6px 4px', borderRadius: 6, textAlign: 'center', fontSize: 12 },
  convList: { flex: 1, overflowY: 'auto' },
  convItem: { padding: '12px 16px', cursor: 'pointer', borderBottom: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  convItemActive: { background: '#334155' },
  badge: { fontSize: 10, padding: '2px 8px', borderRadius: 10, color: '#fff', fontWeight: 600, textTransform: 'uppercase', whiteSpace: 'nowrap' },
  chatArea: { flex: 1, display: 'flex', flexDirection: 'column', background: '#f8fafc' },
  chatHeader: { padding: 16, background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  mensajes: { flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 8 },
  burbuja: { maxWidth: '70%', padding: '10px 14px', borderRadius: 12, fontSize: 14, wordBreak: 'break-word' },
  entrada: { alignSelf: 'flex-start', background: '#e2e8f0', color: '#1e293b' },
  salida: { alignSelf: 'flex-end', background: '#3b82f6', color: '#fff' },
  inputRow: { display: 'flex', gap: 8, padding: 16, background: '#fff', borderTop: '1px solid #e2e8f0' },
  input: { flex: 1, padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, outline: 'none' },
  btn: { padding: '10px 20px', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: 14 },
  btnPrimary: { background: '#3b82f6', color: '#fff' },
  btnSuccess: { background: '#10b981', color: '#fff' },
  btnWarning: { background: '#f59e0b', color: '#fff' },
  btnDanger: { background: '#ef4444', color: '#fff' },
  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  modalBox: { background: '#fff', padding: 24, borderRadius: 12, width: 400, maxWidth: '90%' },
  formGroup: { marginBottom: 16 },
  label: { display: 'block', marginBottom: 4, fontWeight: 600, fontSize: 14 },
  select: { width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14 },
  placeholder: { flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#94a3b8', fontSize: 18 },
  acciones: { display: 'flex', gap: 8, padding: '8px 16px', background: '#fff', borderTop: '1px solid #e2e8f0' },
  img: { maxWidth: 200, borderRadius: 8, marginTop: 4, cursor: 'pointer' },
  configNav: { padding: '12px 16px', borderBottom: '1px solid #334155' },
  configNavLabel: { fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', marginBottom: 8 },
  configNavBtn: { width: '100%', padding: '10px 16px', border: 'none', background: 'transparent', color: '#94a3b8', cursor: 'pointer', textAlign: 'left', fontSize: 14, borderRadius: 6, marginBottom: 4 },
  configNavBtnActive: { background: '#334155', color: '#fff' },
  configContainer: { flex: 1, padding: 24, overflowY: 'auto', background: '#f8fafc' },
  configHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 8, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,.1)' },
  th: { padding: '12px 16px', background: '#f1f5f9', textAlign: 'left', fontWeight: 600, fontSize: 13, borderBottom: '1px solid #e2e8f0' },
  td: { padding: '12px 16px', borderBottom: '1px solid #f1f5f9', fontSize: 14 },
  badgeActivo: { padding: '2px 10px', borderRadius: 10, fontSize: 12, fontWeight: 600 },
  btnSmall: { padding: '6px 12px', fontSize: 12, border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 },
};

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await axios.post(`${API}/api/auth/login`, { email, password });
      onLogin(data);
    } catch {
      setError('Credenciales inválidas');
    }
  };

  return (
    <div style={estilos.loginWrap}>
      <form style={estilos.loginBox} onSubmit={handleSubmit}>
        <h2 style={{ marginTop: 0, textAlign: 'center' }}>Chatbot WS</h2>
        <p style={{ textAlign: 'center', color: '#6b7280' }}>Panel de Vendedores</p>
        {error && <p style={{ color: '#ef4444', textAlign: 'center' }}>{error}</p>}
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Email</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Password</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button style={{ ...estilos.btn, ...estilos.btnPrimary, width: '100%' }} type="submit">Iniciar sesión</button>
      </form>
    </div>
  );
}

function ModalCuenta({ onClose, onSubmit }) {
  const [descripcion, setDescripcion] = useState('');
  const [valor, setValor] = useState('');

  const handle = (e) => {
    e.preventDefault();
    onSubmit({ descripcion, valor });
  };

  return (
    <div style={estilos.modalOverlay} onClick={onClose}>
      <form style={estilos.modalBox} onClick={(e) => e.stopPropagation()} onSubmit={handle}>
        <h3 style={{ marginTop: 0 }}>Enviar datos bancarios</h3>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Descripción del pedido</label>
          <textarea style={{ ...estilos.input, width: '100%', boxSizing: 'border-box', minHeight: 60, resize: 'vertical' }} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} required />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Valor total ($)</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} type="number" min="0" step="100" value={valor} onChange={(e) => setValor(e.target.value)} required />
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" style={{ ...estilos.btn, background: '#e2e8f0' }} onClick={onClose}>Cancelar</button>
          <button type="submit" style={{ ...estilos.btn, ...estilos.btnPrimary }}>Enviar al cliente</button>
        </div>
      </form>
    </div>
  );
}

function ModalPago({ onClose, onSubmit }) {
  const [guia, setGuia] = useState('');
  const [transportadora, setTransportadora] = useState(TRANSPORTADORAS[0]);

  const handle = (e) => {
    e.preventDefault();
    onSubmit({ guia, transportadora });
  };

  return (
    <div style={estilos.modalOverlay} onClick={onClose}>
      <form style={estilos.modalBox} onClick={(e) => e.stopPropagation()} onSubmit={handle}>
        <h3 style={{ marginTop: 0 }}>Confirmar pago recibido</h3>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Número de guía</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} value={guia} onChange={(e) => setGuia(e.target.value)} placeholder="Opcional" />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Transportadora</label>
          <select style={estilos.select} value={transportadora} onChange={(e) => setTransportadora(e.target.value)}>
            {TRANSPORTADORAS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" style={{ ...estilos.btn, background: '#e2e8f0' }} onClick={onClose}>Cancelar</button>
          <button type="submit" style={{ ...estilos.btn, ...estilos.btnSuccess }}>Confirmar pago</button>
        </div>
      </form>
    </div>
  );
}

function ModalVendedor({ onClose, onSubmit, editando, tiendas }) {
  const [nombre, setNombre] = useState(editando?.nombre || '');
  const [email, setEmail] = useState(editando?.email || '');
  const [password, setPassword] = useState('');
  const [tiendaId, setTiendaId] = useState(editando?.tienda_id || (tiendas[0]?.id || ''));
  const [rol, setRol] = useState(editando?.rol || 'vendedor');
  const [error, setError] = useState('');

  const handle = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await onSubmit({ nombre, email, password: password || undefined, tienda_id: parseInt(tiendaId, 10), rol }, editando?.id);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar');
    }
  };

  return (
    <div style={estilos.modalOverlay} onClick={onClose}>
      <form style={estilos.modalBox} onClick={(e) => e.stopPropagation()} onSubmit={handle}>
        <h3 style={{ marginTop: 0 }}>{editando ? 'Editar vendedor' : 'Nuevo vendedor'}</h3>
        {error && <p style={{ color: '#ef4444', margin: '0 0 12px' }}>{error}</p>}
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Nombre</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Email</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>{editando ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña'}</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} {...(!editando ? { required: true } : {})} />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Tienda</label>
          <select style={estilos.select} value={tiendaId} onChange={(e) => setTiendaId(e.target.value)}>
            {tiendas.map((t) => (
              <option key={t.id} value={t.id}>{t.nombre} ({t.ciudad})</option>
            ))}
          </select>
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Rol</label>
          <select style={estilos.select} value={rol} onChange={(e) => setRol(e.target.value)}>
            <option value="vendedor">Vendedor</option>
            <option value="admin">Admin</option>
            <option value="sysadmin">Sysadmin</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" style={{ ...estilos.btn, background: '#e2e8f0' }} onClick={onClose}>Cancelar</button>
          <button type="submit" style={{ ...estilos.btn, ...estilos.btnPrimary }}>{editando ? 'Guardar' : 'Crear'}</button>
        </div>
      </form>
    </div>
  );
}

function ModalCuentaBancaria({ onClose, onSubmit, editando, tiendas }) {
  const [banco, setBanco] = useState(editando?.banco || '');
  const [tipoCuenta, setTipoCuenta] = useState(editando?.tipo_cuenta || 'Ahorros');
  const [numero, setNumero] = useState(editando?.numero || '');
  const [titular, setTitular] = useState(editando?.titular || '');
  const [tiendaIds, setTiendaIds] = useState(editando?.tiendas?.map((t) => t.id) || []);
  const [error, setError] = useState('');

  const toggleTienda = (id) => {
    setTiendaIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const handle = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await onSubmit({ banco, tipo_cuenta: tipoCuenta, numero, titular, tienda_ids: tiendaIds }, editando?.id);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al guardar');
    }
  };

  return (
    <div style={estilos.modalOverlay} onClick={onClose}>
      <form style={estilos.modalBox} onClick={(e) => e.stopPropagation()} onSubmit={handle}>
        <h3 style={{ marginTop: 0 }}>{editando ? 'Editar cuenta' : 'Nueva cuenta bancaria'}</h3>
        {error && <p style={{ color: '#ef4444', margin: '0 0 12px' }}>{error}</p>}
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Banco</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} value={banco} onChange={(e) => setBanco(e.target.value)} required />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Tipo de cuenta</label>
          <select style={estilos.select} value={tipoCuenta} onChange={(e) => setTipoCuenta(e.target.value)}>
            <option value="Ahorros">Ahorros</option>
            <option value="Corriente">Corriente</option>
          </select>
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Número de cuenta</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} value={numero} onChange={(e) => setNumero(e.target.value)} required />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Titular</label>
          <input style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} value={titular} onChange={(e) => setTitular(e.target.value)} required />
        </div>
        <div style={estilos.formGroup}>
          <label style={estilos.label}>Asignar a tiendas</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 150, overflowY: 'auto', padding: 8, border: '1px solid #d1d5db', borderRadius: 8 }}>
            {tiendas.map((t) => (
              <label key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer' }}>
                <input type="checkbox" checked={tiendaIds.includes(t.id)} onChange={() => toggleTienda(t.id)} />
                {t.nombre} ({t.ciudad})
              </label>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" style={{ ...estilos.btn, background: '#e2e8f0' }} onClick={onClose}>Cancelar</button>
          <button type="submit" style={{ ...estilos.btn, ...estilos.btnPrimary }}>{editando ? 'Guardar' : 'Crear'}</button>
        </div>
      </form>
    </div>
  );
}

function ConfigVendedores({ headers }) {
  const [vendedores, setVendedores] = useState([]);
  const [tiendas, setTiendas] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState(null);

  useEffect(() => {
    fetchVendedores();
    fetchTiendas();
  }, []);

  const fetchVendedores = async () => {
    try {
      const { data } = await axios.get(`${API}/api/config/vendedores`, { headers });
      setVendedores(data);
    } catch (err) {
      console.error('Error cargando vendedores:', err);
    }
  };

  const fetchTiendas = async () => {
    try {
      const { data } = await axios.get(`${API}/api/config/tiendas`, { headers });
      setTiendas(data);
    } catch (err) {
      console.error('Error cargando tiendas:', err);
    }
  };

  const handleSubmit = async (formData, id) => {
    if (id) {
      await axios.put(`${API}/api/config/vendedores/${id}`, formData, { headers });
    } else {
      await axios.post(`${API}/api/config/vendedores`, formData, { headers });
    }
    setModalOpen(false);
    setEditando(null);
    fetchVendedores();
  };

  const handleToggle = async (id) => {
    try {
      await axios.patch(`${API}/api/config/vendedores/${id}/toggle`, {}, { headers });
      fetchVendedores();
    } catch (err) {
      alert(err.response?.data?.error || 'Error');
    }
  };

  return (
    <div style={estilos.configContainer}>
      <div style={estilos.configHeader}>
        <h2 style={{ margin: 0 }}>Vendedores</h2>
        <button style={{ ...estilos.btn, ...estilos.btnPrimary }} onClick={() => { setEditando(null); setModalOpen(true); }}>+ Nuevo vendedor</button>
      </div>
      <table style={estilos.table}>
        <thead>
          <tr>
            <th style={estilos.th}>Nombre</th>
            <th style={estilos.th}>Email</th>
            <th style={estilos.th}>Tienda</th>
            <th style={estilos.th}>Rol</th>
            <th style={estilos.th}>Estado</th>
            <th style={estilos.th}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {vendedores.map((v) => (
            <tr key={v.id}>
              <td style={estilos.td}>{v.nombre}</td>
              <td style={estilos.td}>{v.email}</td>
              <td style={estilos.td}>{v.tienda_nombre || '—'}</td>
              <td style={estilos.td}>
                <span style={{
                  ...estilos.badgeActivo,
                  background: v.rol === 'sysadmin' ? '#7c3aed' : v.rol === 'admin' ? '#3b82f6' : '#6b7280',
                  color: '#fff',
                }}>{v.rol}</span>
              </td>
              <td style={estilos.td}>
                <span style={{
                  ...estilos.badgeActivo,
                  background: v.activo ? '#10b981' : '#ef4444',
                  color: '#fff',
                }}>{v.activo ? 'Activo' : 'Inactivo'}</span>
              </td>
              <td style={estilos.td}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    style={{ ...estilos.btnSmall, background: '#3b82f6', color: '#fff' }}
                    onClick={() => { setEditando(v); setModalOpen(true); }}
                  >Editar</button>
                  <button
                    style={{ ...estilos.btnSmall, background: v.activo ? '#ef4444' : '#10b981', color: '#fff' }}
                    onClick={() => handleToggle(v.id)}
                  >{v.activo ? 'Desactivar' : 'Activar'}</button>
                </div>
              </td>
            </tr>
          ))}
          {vendedores.length === 0 && (
            <tr><td style={{ ...estilos.td, textAlign: 'center', color: '#94a3b8' }} colSpan={6}>No hay vendedores registrados</td></tr>
          )}
        </tbody>
      </table>
      {modalOpen && (
        <ModalVendedor
          onClose={() => { setModalOpen(false); setEditando(null); }}
          onSubmit={handleSubmit}
          editando={editando}
          tiendas={tiendas}
        />
      )}
    </div>
  );
}

function ConfigCuentas({ headers }) {
  const [cuentas, setCuentas] = useState([]);
  const [tiendas, setTiendas] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState(null);

  useEffect(() => {
    fetchCuentas();
    fetchTiendas();
  }, []);

  const fetchCuentas = async () => {
    try {
      const { data } = await axios.get(`${API}/api/config/cuentas`, { headers });
      setCuentas(data);
    } catch (err) {
      console.error('Error cargando cuentas:', err);
    }
  };

  const fetchTiendas = async () => {
    try {
      const { data } = await axios.get(`${API}/api/config/tiendas`, { headers });
      setTiendas(data);
    } catch (err) {
      console.error('Error cargando tiendas:', err);
    }
  };

  const handleSubmit = async (formData, id) => {
    if (id) {
      await axios.put(`${API}/api/config/cuentas/${id}`, formData, { headers });
    } else {
      await axios.post(`${API}/api/config/cuentas`, formData, { headers });
    }
    setModalOpen(false);
    setEditando(null);
    fetchCuentas();
  };

  const handleToggle = async (id) => {
    try {
      await axios.patch(`${API}/api/config/cuentas/${id}/toggle`, {}, { headers });
      fetchCuentas();
    } catch (err) {
      alert(err.response?.data?.error || 'Error');
    }
  };

  const handleEliminar = async (id) => {
    if (!confirm('¿Estás seguro de eliminar esta cuenta bancaria?')) return;
    try {
      await axios.delete(`${API}/api/config/cuentas/${id}`, { headers });
      fetchCuentas();
    } catch (err) {
      alert(err.response?.data?.error || 'Error');
    }
  };

  return (
    <div style={estilos.configContainer}>
      <div style={estilos.configHeader}>
        <h2 style={{ margin: 0 }}>Cuentas Bancarias</h2>
        <button style={{ ...estilos.btn, ...estilos.btnPrimary }} onClick={() => { setEditando(null); setModalOpen(true); }}>+ Nueva cuenta</button>
      </div>
      <table style={estilos.table}>
        <thead>
          <tr>
            <th style={estilos.th}>Banco</th>
            <th style={estilos.th}>Tipo</th>
            <th style={estilos.th}>Número</th>
            <th style={estilos.th}>Titular</th>
            <th style={estilos.th}>Tiendas</th>
            <th style={estilos.th}>Estado</th>
            <th style={estilos.th}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {cuentas.map((c) => (
            <tr key={c.id}>
              <td style={estilos.td}>{c.banco}</td>
              <td style={estilos.td}>{c.tipo_cuenta}</td>
              <td style={estilos.td}>{c.numero}</td>
              <td style={estilos.td}>{c.titular}</td>
              <td style={estilos.td}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {c.tiendas?.map((t) => (
                    <span key={t.id} style={{ ...estilos.badgeActivo, background: '#6366f1', color: '#fff', fontSize: 11 }}>{t.nombre}</span>
                  ))}
                  {(!c.tiendas || c.tiendas.length === 0) && <span style={{ color: '#94a3b8', fontSize: 12 }}>Sin asignar</span>}
                </div>
              </td>
              <td style={estilos.td}>
                <span style={{
                  ...estilos.badgeActivo,
                  background: c.activa ? '#10b981' : '#ef4444',
                  color: '#fff',
                }}>{c.activa ? 'Activa' : 'Inactiva'}</span>
              </td>
              <td style={estilos.td}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    style={{ ...estilos.btnSmall, background: '#3b82f6', color: '#fff' }}
                    onClick={() => { setEditando(c); setModalOpen(true); }}
                  >Editar</button>
                  <button
                    style={{ ...estilos.btnSmall, background: c.activa ? '#ef4444' : '#10b981', color: '#fff' }}
                    onClick={() => handleToggle(c.id)}
                  >{c.activa ? 'Desactivar' : 'Activar'}</button>
                  <button
                    style={{ ...estilos.btnSmall, background: '#374151', color: '#fff' }}
                    onClick={() => handleEliminar(c.id)}
                  >Eliminar</button>
                </div>
              </td>
            </tr>
          ))}
          {cuentas.length === 0 && (
            <tr><td style={{ ...estilos.td, textAlign: 'center', color: '#94a3b8' }} colSpan={7}>No hay cuentas registradas</td></tr>
          )}
        </tbody>
      </table>
      {modalOpen && (
        <ModalCuentaBancaria
          onClose={() => { setModalOpen(false); setEditando(null); }}
          onSubmit={handleSubmit}
          editando={editando}
          tiendas={tiendas}
        />
      )}
    </div>
  );
}

function ConfigTiendas({ headers }) {
  const [tiendas, setTiendas] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState(null);

  useEffect(() => { fetchTiendas(); }, []);

  const fetchTiendas = async () => {
    try {
      const { data } = await axios.get(`${API}/api/config/tiendas`, { headers });
      setTiendas(data);
    } catch (err) {
      console.error('Error cargando tiendas:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const body = { nombre: form.get('nombre'), ciudad: form.get('ciudad'), direccion: form.get('direccion') };
    try {
      if (editando) {
        await axios.put(`${API}/api/config/tiendas/${editando.id}`, body, { headers });
      } else {
        await axios.post(`${API}/api/config/tiendas`, body, { headers });
      }
      setModalOpen(false);
      setEditando(null);
      fetchTiendas();
    } catch (err) {
      alert(err.response?.data?.error || 'Error al guardar');
    }
  };

  return (
    <div style={estilos.configContainer}>
      <div style={estilos.configHeader}>
        <h2 style={{ margin: 0 }}>Tiendas</h2>
        <button style={{ ...estilos.btn, ...estilos.btnPrimary }} onClick={() => { setEditando(null); setModalOpen(true); }}>+ Nueva tienda</button>
      </div>
      <table style={estilos.table}>
        <thead>
          <tr>
            <th style={estilos.th}>ID</th>
            <th style={estilos.th}>Nombre</th>
            <th style={estilos.th}>Ciudad</th>
            <th style={estilos.th}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {tiendas.map((t) => (
            <tr key={t.id}>
              <td style={estilos.td}>{t.id}</td>
              <td style={estilos.td}>{t.nombre}</td>
              <td style={estilos.td}>{t.ciudad}</td>
              <td style={estilos.td}>
                <button style={{ ...estilos.btnSmall, background: '#3b82f6', color: '#fff' }} onClick={() => { setEditando(t); setModalOpen(true); }}>Editar</button>
              </td>
            </tr>
          ))}
          {tiendas.length === 0 && (
            <tr><td style={{ ...estilos.td, textAlign: 'center', color: '#94a3b8' }} colSpan={4}>No hay tiendas</td></tr>
          )}
        </tbody>
      </table>
      {modalOpen && (
        <div style={estilos.modalOverlay} onClick={() => { setModalOpen(false); setEditando(null); }}>
          <form style={estilos.modalBox} onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
            <h3 style={{ marginTop: 0 }}>{editando ? 'Editar tienda' : 'Nueva tienda'}</h3>
            <div style={estilos.formGroup}>
              <label style={estilos.label}>Nombre</label>
              <input name="nombre" style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} defaultValue={editando?.nombre || ''} required />
            </div>
            <div style={estilos.formGroup}>
              <label style={estilos.label}>Ciudad</label>
              <input name="ciudad" style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} defaultValue={editando?.ciudad || ''} required />
            </div>
            <div style={estilos.formGroup}>
              <label style={estilos.label}>Dirección</label>
              <input name="direccion" style={{ ...estilos.input, width: '100%', boxSizing: 'border-box' }} defaultValue={editando?.direccion || ''} required />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" style={{ ...estilos.btn, background: '#e2e8f0' }} onClick={() => { setModalOpen(false); setEditando(null); }}>Cancelar</button>
              <button type="submit" style={{ ...estilos.btn, ...estilos.btnPrimary }}>{editando ? 'Guardar' : 'Crear'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ConfigLogs({ headers }) {
  const [logs, setLogs] = useState([]);

  useEffect(() => { fetchLogs(); }, []);

  const fetchLogs = async () => {
    try {
      const { data } = await axios.get(`${API}/api/config/logs`, { headers });
      setLogs(data);
    } catch (err) {
      console.error('Error cargando logs:', err);
    }
  };

  return (
    <div style={estilos.configContainer}>
      <div style={estilos.configHeader}>
        <h2 style={{ margin: 0 }}>Logs de actividad</h2>
        <button style={{ ...estilos.btn, background: '#475569', color: '#fff' }} onClick={fetchLogs}>Actualizar</button>
      </div>
      <table style={estilos.table}>
        <thead>
          <tr>
            <th style={estilos.th}>Fecha</th>
            <th style={estilos.th}>Hora</th>
            <th style={estilos.th}>IP</th>
            <th style={estilos.th}>Usuario</th>
            <th style={estilos.th}>Acción</th>
            <th style={estilos.th}>Detalle</th>
            <th style={estilos.th}>Conv.</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((l) => {
            const fecha = new Date(l.fecha);
            return (
              <tr key={l.id}>
                <td style={estilos.td}>{fecha.toLocaleDateString('es-CO')}</td>
                <td style={estilos.td}>{fecha.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                <td style={estilos.td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{l.ip}</span></td>
                <td style={estilos.td}>{l.usuario_nombre || '—'}</td>
                <td style={estilos.td}>
                  <span style={{ ...estilos.badgeActivo, background: '#6366f1', color: '#fff' }}>{l.accion}</span>
                </td>
                <td style={{ ...estilos.td, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.detalle}</td>
                <td style={estilos.td}>{l.conv_id || '—'}</td>
              </tr>
            );
          })}
          {logs.length === 0 && (
            <tr><td style={{ ...estilos.td, textAlign: 'center', color: '#94a3b8' }} colSpan={7}>No hay logs</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [auth, setAuth] = useState(null);
  const [convs, setConvs] = useState([]);
  const [selConvId, setSelConvId] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState('');
  const [stats, setStats] = useState({ en_atencion: 0, pago_pendiente: 0, total_hoy: 0 });
  const [modalCuenta, setModalCuenta] = useState(false);
  const [modalPago, setModalPago] = useState(false);
  const [vista, setVista] = useState('conversaciones');
  const socketRef = useRef(null);
  const mensajesRef = useRef(null);

  const token = auth?.token;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    if (!token) return;

    const socket = io(API);
    socketRef.current = socket;

    if (['sysadmin', 'admin'].includes(auth.vendedor.rol)) {
      socket.emit('unirse-todas');
    } else {
      socket.emit('unirse-tienda', auth.vendedor.tienda_id);
    }

    const refreshConvs = () => fetchConvs();
    const refreshMsgs = (data) => {
      if (data.convId === selConvId) fetchMensajes(data.convId);
      fetchConvs();
      fetchStats();
    };

    socket.on('nueva-conversacion', refreshConvs);
    socket.on('nueva-foto', refreshMsgs);
    socket.on('nuevo-mensaje', refreshMsgs);
    socket.on('comprobante-recibido', refreshMsgs);
    socket.on('estado-actualizado', refreshMsgs);

    return () => socket.disconnect();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetchConvs();
    fetchStats();
  }, [token]);

  useEffect(() => {
    if (selConvId) fetchMensajes(selConvId);
  }, [selConvId]);

  useEffect(() => {
    if (mensajesRef.current) {
      mensajesRef.current.scrollTop = mensajesRef.current.scrollHeight;
    }
  }, [mensajes]);

  const fetchConvs = async () => {
    try {
      const { data } = await axios.get(`${API}/api/panel/conversaciones`, { headers });
      setConvs(data);
    } catch (err) {
      console.error('Error cargando conversaciones:', err);
    }
  };

  const fetchStats = async () => {
    try {
      const { data } = await axios.get(`${API}/api/panel/stats`, { headers });
      setStats(data);
    } catch (err) {
      console.error('Error cargando stats:', err);
    }
  };

  const fetchMensajes = async (convId) => {
    try {
      const { data } = await axios.get(`${API}/api/panel/conversaciones/${convId}/mensajes`, { headers });
      setMensajes(data);
    } catch (err) {
      console.error('Error cargando mensajes:', err);
    }
  };

  const enviarTexto = async (e) => {
    e.preventDefault();
    if (!texto.trim() || !selConvId) return;
    try {
      await axios.post(`${API}/api/panel/conversaciones/${selConvId}/mensaje`, { texto }, { headers });
      setTexto('');
      await fetchMensajes(selConvId);
    } catch (err) {
      console.error('Error enviando mensaje:', err);
    }
  };

  const handleEnviarCuenta = async ({ descripcion, valor }) => {
    try {
      await axios.post(`${API}/api/panel/conversaciones/${selConvId}/enviar-cuenta`, { descripcion, valor }, { headers });
      setModalCuenta(false);
      await fetchMensajes(selConvId);
      await fetchConvs();
    } catch (err) {
      console.error('Error enviando cuenta:', err);
    }
  };

  const handleConfirmarPago = async ({ guia, transportadora }) => {
    try {
      await axios.post(`${API}/api/panel/conversaciones/${selConvId}/confirmar-pago`, { guia, transportadora }, { headers });
      setModalPago(false);
      await fetchMensajes(selConvId);
      await fetchConvs();
    } catch (err) {
      console.error('Error confirmando pago:', err);
    }
  };

  if (!auth) return <LoginScreen onLogin={setAuth} />;

  const convSel = convs.find((c) => c.id === selConvId);
  const esSysadmin = auth.vendedor.rol === 'sysadmin';

  return (
    <div style={estilos.app}>
      {/* Sidebar */}
      <div style={estilos.sidebar}>
        <div style={estilos.sidebarHeader}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 18 }}>Chatbot WS</strong>
            <button style={{ ...estilos.btn, background: '#475569', color: '#fff', fontSize: 12, padding: '4px 12px' }} onClick={() => { setAuth(null); setVista('conversaciones'); }}>Salir</button>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#94a3b8' }}>{auth.vendedor.nombre} ({auth.vendedor.rol})</p>
          <div style={estilos.statsRow}>
            <div style={{ ...estilos.statBadge, background: '#f59e0b' }}>En atención: {stats.en_atencion}</div>
            <div style={{ ...estilos.statBadge, background: '#ef4444' }}>Pago pend: {stats.pago_pendiente}</div>
            <div style={{ ...estilos.statBadge, background: '#3b82f6' }}>Hoy: {stats.total_hoy}</div>
          </div>
        </div>

        {/* Navegación */}
        <div style={estilos.configNav}>
          <button
            style={{ ...estilos.configNavBtn, ...(vista === 'conversaciones' ? estilos.configNavBtnActive : {}) }}
            onClick={() => { setVista('conversaciones'); }}
          >Conversaciones</button>
          {esSysadmin && (
            <>
              <div style={estilos.configNavLabel}>Configuración</div>
              <button
                style={{ ...estilos.configNavBtn, ...(vista === 'config-vendedores' ? estilos.configNavBtnActive : {}) }}
                onClick={() => { setVista('config-vendedores'); setSelConvId(null); }}
              >Vendedores</button>
              <button
                style={{ ...estilos.configNavBtn, ...(vista === 'config-cuentas' ? estilos.configNavBtnActive : {}) }}
                onClick={() => { setVista('config-cuentas'); setSelConvId(null); }}
              >Cuentas bancarias</button>
              <button
                style={{ ...estilos.configNavBtn, ...(vista === 'config-tiendas' ? estilos.configNavBtnActive : {}) }}
                onClick={() => { setVista('config-tiendas'); setSelConvId(null); }}
              >Tiendas</button>
              <button
                style={{ ...estilos.configNavBtn, ...(vista === 'config-logs' ? estilos.configNavBtnActive : {}) }}
                onClick={() => { setVista('config-logs'); setSelConvId(null); }}
              >Logs</button>
            </>
          )}
        </div>

        {/* Lista de conversaciones */}
        {vista === 'conversaciones' && (
          <div style={estilos.convList}>
            {convs.map((c) => (
              <div
                key={c.id}
                style={{ ...estilos.convItem, ...(c.id === selConvId ? estilos.convItemActive : {}) }}
                onClick={() => setSelConvId(c.id)}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{c.cliente_nombre || c.telefono}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>{c.tienda_nombre || 'Sin tienda'}</div>
                </div>
                <span style={{ ...estilos.badge, background: BADGE_COLORES[c.estado] || '#6b7280' }}>
                  {c.estado.replace(/_/g, ' ')}
                </span>
              </div>
            ))}
            {convs.length === 0 && <p style={{ padding: 16, color: '#94a3b8', textAlign: 'center' }}>Sin conversaciones activas</p>}
          </div>
        )}
      </div>

      {/* Área principal */}
      {vista === 'conversaciones' ? (
        selConvId ? (
          <div style={estilos.chatArea}>
            <div style={estilos.chatHeader}>
              <div>
                <strong>{convSel?.cliente_nombre || convSel?.telefono}</strong>
                <span style={{ marginLeft: 8, ...estilos.badge, background: BADGE_COLORES[convSel?.estado] || '#6b7280' }}>
                  {convSel?.estado.replace(/_/g, ' ')}
                </span>
              </div>
              <span style={{ fontSize: 13, color: '#94a3b8' }}>{convSel?.tienda_nombre}</span>
            </div>

            {convSel && ['en_atencion', 'fotos_recibidas'].includes(convSel.estado) && (
              <div style={estilos.acciones}>
                <button style={{ ...estilos.btn, ...estilos.btnWarning }} onClick={() => setModalCuenta(true)}>Enviar datos bancarios</button>
              </div>
            )}
            {convSel && convSel.estado === 'pago_pendiente' && (
              <div style={estilos.acciones}>
                <button style={{ ...estilos.btn, ...estilos.btnSuccess }} onClick={() => setModalPago(true)}>Confirmar pago recibido</button>
              </div>
            )}

            <div style={estilos.mensajes} ref={mensajesRef}>
              {mensajes.map((m) => (
                <div key={m.id} style={{ ...estilos.burbuja, ...(m.direccion === 'entrada' ? estilos.entrada : estilos.salida) }}>
                  {m.contenido && <div>{m.contenido}</div>}
                  {m.media_url && (
                    <a href={m.media_url} target="_blank" rel="noopener noreferrer">
                      <img src={m.media_url} alt="media" style={estilos.img} />
                    </a>
                  )}
                  <div style={{ fontSize: 10, marginTop: 4, opacity: 0.7 }}>
                    {new Date(m.enviado_en).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))}
            </div>

            <form style={estilos.inputRow} onSubmit={enviarTexto}>
              <input
                style={estilos.input}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Escribe un mensaje..."
              />
              <button style={{ ...estilos.btn, ...estilos.btnPrimary }} type="submit">Enviar</button>
            </form>
          </div>
        ) : (
          <div style={estilos.placeholder}>Selecciona una conversación</div>
        )
      ) : vista === 'config-vendedores' ? (
        <ConfigVendedores headers={headers} />
      ) : vista === 'config-cuentas' ? (
        <ConfigCuentas headers={headers} />
      ) : vista === 'config-tiendas' ? (
        <ConfigTiendas headers={headers} />
      ) : vista === 'config-logs' ? (
        <ConfigLogs headers={headers} />
      ) : null}

      {modalCuenta && <ModalCuenta onClose={() => setModalCuenta(false)} onSubmit={handleEnviarCuenta} />}
      {modalPago && <ModalPago onClose={() => setModalPago(false)} onSubmit={handleConfirmarPago} />}
    </div>
  );
}
