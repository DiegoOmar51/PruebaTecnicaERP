import frappe
from frappe.model.document import Document
from frappe.desk.doctype.tag.tag import add_tag


class ProductoExterno(Document):
	def after_insert(self):
		if not self.stock:
			add_tag("Sin Stock", "Producto Externo", self.name)