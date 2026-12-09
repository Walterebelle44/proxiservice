from django.utils.translation import gettext as _
from fpdf import FPDF

EMERALD = (4, 120, 87)
SLATE = (30, 41, 59)
MUTED = (100, 116, 139)


def _fmt_price(value):
    return f"{int(value):n} FCFA".replace("\u202f", " ").replace(",", " ")


def quote_pdf(req):
    """Devis PDF d'une page pour une demande acceptée (devis renseigné par l'artisan)."""
    artisan = req.artisan.user
    zone = req.artisan.zone
    pdf = FPDF(unit="mm", format="A4")
    pdf.set_auto_page_break(False)
    pdf.add_page()

    pdf.set_fill_color(*EMERALD)
    pdf.rect(0, 0, 210, 34, "F")
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("helvetica", "B", 20)
    pdf.set_xy(15, 9)
    pdf.cell(0, 10, "ProxiService", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10)
    pdf.cell(0, 7, str(_("Devis de prestation emis via la plateforme")), new_x="LMARGIN", new_y="NEXT")

    pdf.set_text_color(*SLATE)
    pdf.set_font("helvetica", "B", 16)
    pdf.set_xy(15, 44)
    pdf.cell(0, 9, str(_("Devis n° {id}")).format(id=req.id), new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10)
    pdf.set_text_color(*MUTED)
    issued = req.responded_at.strftime('%d/%m/%Y') if req.responded_at else req.created_at.strftime('%d/%m/%Y')
    pdf.cell(0, 6, str(_("Emis le {date}")).format(date=issued), new_x="LMARGIN", new_y="NEXT")

    y = pdf.get_y() + 6
    pdf.set_fill_color(246, 247, 249)
    pdf.set_draw_color(226, 232, 240)
    pdf.rect(15, y, 87, 30, "DF")
    pdf.rect(108, y, 87, 30, "DF")
    pdf.set_xy(19, y + 4)
    pdf.set_font("helvetica", "B", 9)
    pdf.set_text_color(*EMERALD)
    pdf.cell(80, 5, str(_("ARTISAN")), new_x="LMARGIN", new_y="NEXT")
    pdf.set_x(19)
    pdf.set_font("helvetica", "B", 11)
    pdf.set_text_color(*SLATE)
    pdf.cell(80, 6, artisan.full_name, new_x="LMARGIN", new_y="NEXT")
    pdf.set_x(19)
    pdf.set_font("helvetica", "", 9)
    pdf.set_text_color(*MUTED)
    pdf.cell(80, 5, ", ".join(c.name for c in req.artisan.categories.all()), new_x="LMARGIN", new_y="NEXT")
    pdf.set_x(19)
    pdf.cell(80, 5, f"{zone.district}, {zone.city} - {zone.country}".strip(" -"), new_x="LMARGIN", new_y="NEXT")

    pdf.set_xy(112, y + 4)
    pdf.set_font("helvetica", "B", 9)
    pdf.set_text_color(*EMERALD)
    pdf.cell(80, 5, str(_("CLIENT")), new_x="LMARGIN", new_y="NEXT")
    pdf.set_x(112)
    pdf.set_font("helvetica", "B", 11)
    pdf.set_text_color(*SLATE)
    pdf.cell(80, 6, req.client.full_name, new_x="LMARGIN", new_y="NEXT")
    pdf.set_x(112)
    pdf.set_font("helvetica", "", 9)
    pdf.set_text_color(*MUTED)
    pdf.cell(80, 5, req.client.phone, new_x="LMARGIN", new_y="NEXT")

    pdf.set_xy(15, y + 38)
    pdf.set_font("helvetica", "B", 11)
    pdf.set_text_color(*SLATE)
    pdf.cell(0, 7, str(_("Prestation demandée")), new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10)
    pdf.set_text_color(71, 85, 105)
    pdf.multi_cell(0, 5.5, req.description)
    pdf.ln(1)
    pdf.cell(
        0, 6,
        str(_("Lieu : {address}  ·  Categorie : {category}")).format(address=req.address, category=req.category.name)
        + ("  ·  " + str(_("URGENT")) if req.urgent else ""),
        new_x="LMARGIN", new_y="NEXT",
    )

    pdf.ln(6)
    pdf.set_fill_color(236, 253, 245)
    pdf.rect(15, pdf.get_y(), 180, 24, "F")
    y2 = pdf.get_y() + 4
    pdf.set_xy(19, y2)
    pdf.set_font("helvetica", "B", 9)
    pdf.set_text_color(*EMERALD)
    pdf.cell(85, 5, str(_("MONTANT PROPOSE")), new_x="RIGHT", new_y="TOP")
    pdf.cell(85, 5, str(_("DELAI ESTIME")), new_x="LMARGIN", new_y="NEXT")
    pdf.set_xy(19, y2 + 6)
    pdf.set_font("helvetica", "B", 16)
    pdf.set_text_color(*SLATE)
    pdf.cell(85, 9, _fmt_price(req.quote_amount), new_x="RIGHT", new_y="TOP")
    pdf.set_font("helvetica", "", 11)
    pdf.cell(85, 9, req.quote_delay or str(_("A convenir")), new_x="LMARGIN", new_y="NEXT")

    pdf.set_xy(15, 272)
    pdf.set_font("helvetica", "I", 8)
    pdf.set_text_color(*MUTED)
    pdf.multi_cell(
        0, 4,
        str(_("Devis indicatif emis par l'artisan via ProxiService. La plateforme met en relation les parties "
              "et n'est pas partie au contrat : montant et delai restent a convenir entre le client et l'artisan. "
              "proxiservice.app")),
    )
    return bytes(pdf.output())
