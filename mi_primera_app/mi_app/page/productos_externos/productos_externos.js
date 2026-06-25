frappe.pages['productos-externos'].on_page_load = function(wrapper) {
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'Productos Externos',
		single_column: true
	});

	// Barra de búsqueda
	let barra = $(`
		<div style="padding: 15px; display: flex; gap: 10px;">
			<input type="text" class="form-control" id="campo-busqueda" placeholder="Buscar producto..." style="max-width: 300px;">
			<button class="btn btn-default" id="btn-buscar">Buscar</button>
			<select class="form-control" id="filtro-categoria" style="max-width: 250px;">
				<option value="">Todas las categorías</option>
			</select>
		</div>
	`).appendTo(page.body);

	// Área donde se dibuja la tabla
	let contenedor = $('<div style="padding: 15px;"></div>').appendTo(page.body);
	contenedor.html('<p>Cargando productos...</p>');

	let yaImportados = [];  // guardará los product_id ya importados
	let todosLosProductos = [];  // guardamos los productos para filtrar

	// Trae todos los productos de la API
	async function cargarProductos() {
		try {
			const r = await frappe.call({ method: 'mi_primera_app.api.obtener_importados' });
			yaImportados = r.message || [];

			const respuesta = await fetch('https://dummyjson.com/products');
			const datos = await respuesta.json();
			todosLosProductos = datos.products;   // guardamos la lista COMPLETA
			llenarCategorias(todosLosProductos);  // llenamos el dropdown una sola vez
			pintarTabla(datos.products);
		} catch (error) {
			contenedor.html('<p style="color:red;">Error al cargar: ' + error + '</p>');
		}
	}

	// Busca productos por texto
	async function buscarProductos(texto) {
		try {
			contenedor.html('<p>Buscando...</p>');
			const respuesta = await fetch('https://dummyjson.com/products/search?q=' + encodeURIComponent(texto));
			const datos = await respuesta.json();
			pintarTabla(datos.products);
		} catch (error) {
			contenedor.html('<p style="color:red;">Error al buscar: ' + error + '</p>');
		}
	}

	// Dibuja la tabla con la lista de productos
	function pintarTabla(productos) {
		//todosLosProductos = productos;  // guardamos la lista actual
		//llenarCategorias(productos);    // actualizamos el dropdown
		let filas = '';
		productos.forEach(function(p) {
			let importado = yaImportados.includes(p.id);
			let estiloFila = importado ? 'style="background-color: #f0f0f0;"' : '';
			let textoBoton = importado ? 'Importado' : 'Importar';
			let deshabilitado = importado ? 'disabled' : '';

			filas += `
				<tr ${estiloFila}>
					<td><img src="${p.thumbnail}" width="50"></td>
					<td>${p.title}</td>
					<td>${p.category}</td>
					<td>${p.price}</td>
					<td>${p.stock}</td>
					<td>
						<button class="btn btn-primary btn-sm btn-importar"
							data-id="${p.id}"
							data-title="${p.title}"
							data-price="${p.price}"
							data-category="${p.category}"
							data-stock="${p.stock}"
							data-thumbnail="${p.thumbnail}"
							${deshabilitado}>
							${textoBoton}
						</button>
					</td>
				</tr>
			`;
		});

		contenedor.html(`
			<table class="table table-bordered">
				<thead>
					<tr>
						<th>Miniatura</th>
						<th>Nombre</th>
						<th>Categoría</th>
						<th>Precio</th>
						<th>Stock</th>
						<th>Acción</th>
					</tr>
				</thead>
				<tbody>${filas}</tbody>
			</table>
		`);

		// Activar los botones Importar
		contenedor.find('.btn-importar').on('click', function() {
			let boton = $(this);
			frappe.call({
				method: 'mi_primera_app.api.importar_producto',
				args: {
					product_id: boton.data('id'),
					title: boton.data('title'),
					price: boton.data('price'),
					category: boton.data('category'),
					stock: boton.data('stock'),
					thumbnail: boton.data('thumbnail')
				},
				callback: function(r) {
					if (r.message.status === 'ok') {
						frappe.show_alert({message: 'Producto importado', indicator: 'green'});
						boton.text('Importado').prop('disabled', true);
						boton.closest('tr').css('background-color', '#f0f0f0');
					} else if (r.message.status === 'duplicado') {
						frappe.show_alert({message: 'Ya estaba importado', indicator: 'orange'});
						boton.text('Importado').prop('disabled', true);
						boton.closest('tr').css('background-color', '#f0f0f0');
					}
				}
			});
		});
	}

	// Conectar el botón Buscar
	barra.find('#btn-buscar').on('click', function() {
		let texto = barra.find('#campo-busqueda').val();
		buscarProductos(texto);
	});

	// Buscar con la tecla Enter
	barra.find('#campo-busqueda').on('keypress', function(e) {
		if (e.which === 13) {
			buscarProductos($(this).val());
		}
	});

	// Cargar todo al abrir la página
	cargarProductos();

	// Llena el dropdown con las categorías únicas de los productos
	function llenarCategorias(productos) {
		let select = barra.find('#filtro-categoria');
		let seleccionActual = select.val();  // recordar lo elegido

		// Sacar categorías únicas
		let categorias = [];
		productos.forEach(function(p) {
			if (p.category && !categorias.includes(p.category)) {
				categorias.push(p.category);
			}
		});
		categorias.sort();

		// Reconstruir las opciones
		let opciones = '<option value="">Todas las categorías</option>';
		categorias.forEach(function(c) {
			opciones += `<option value="${c}">${c}</option>`;
		});
		select.html(opciones);
		select.val(seleccionActual);  // mantener la selección si sigue existiendo
	}

	// Cuando se elige una categoría, filtrar
	barra.find('#filtro-categoria').on('change', function() {
		let categoria = $(this).val();
		if (categoria === '') {
			pintarTabla(todosLosProductos);  // todas
		} else {
			let filtrados = todosLosProductos.filter(function(p) {
				return p.category === categoria;
			});
			pintarTabla(filtrados);
		}
	});
}