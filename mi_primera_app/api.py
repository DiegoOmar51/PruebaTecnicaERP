import frappe


@frappe.whitelist()
def importar_producto(product_id, title, price, description=None, category=None, stock=None, thumbnail=None):
    # 1. ¿Ya existe un producto con ese product_id?
    existe = frappe.db.exists("Producto Externo", {"product_id": product_id})

    if existe:
        # Ya estaba importado → no creamos nada
        return {"status": "duplicado"}

    # 2. No existe → creamos el documento nuevo
    doc = frappe.get_doc({
        "doctype": "Producto Externo",
        "product_id": product_id,
        "title": title,
        "price": price,
        "description": description,
        "category": category,
        "stock": stock,
        "thumbnail": thumbnail,
    })
    doc.insert()
    frappe.db.commit()

    return {"status": "ok"}

@frappe.whitelist()
def obtener_importados():
    # Devuelve la lista de product_id que ya están guardados
    registros = frappe.get_all("Producto Externo", fields=["product_id"])
    return [r.product_id for r in registros]