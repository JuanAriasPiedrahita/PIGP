import EnviarSmsForm from "@/components/shared/EnviarSmsForm";

export default function EnviarSmsReferidosPage() {
  return (
    <EnviarSmsForm
      titulo="Redactar SMS a Referidos"
      volverHref="/referidos"
      volverLabel="Referidos"
      sessionKey="pigp:referidos:envio-sms"
      endpoint="/api/referidos/enviar-sms"
      idsField="referidoIds"
      etiqueta="referido(s)"
    />
  );
}
