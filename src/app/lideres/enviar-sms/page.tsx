import EnviarSmsForm from "@/components/shared/EnviarSmsForm";

export default function EnviarSmsLideresPage() {
  return (
    <EnviarSmsForm
      titulo="Redactar SMS a Líderes"
      volverHref="/lideres"
      volverLabel="Líderes"
      sessionKey="pigp:lideres:envio-sms"
      endpoint="/api/lideres/enviar-sms"
      idsField="liderIds"
      etiqueta="líder(es)"
    />
  );
}
