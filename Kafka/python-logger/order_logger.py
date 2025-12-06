import sys
from kafka import KafkaConsumer, TopicPartition
import json

TOPIC = 'eventos-pedidos'
GROUP_ID = 'grupo-logger-envetos'

# Detectar si queremos modo replay (leer desde el inicio)
MODO_REPLAY = '--replay' in sys.argv

print(f"--- Iniciando Consumer (Replay: {MODO_REPLAY}) ---")

# Configuración básica
consumer = KafkaConsumer(
    bootstrap_servers=['localhost:9092'],
    group_id=GROUP_ID,
    auto_offset_reset='earliest',  # Si no hay offset guardado, lee desde el inicio
    value_deserializer=lambda x: json.loads(x.decode('utf-8')),
    key_deserializer=lambda x: x.decode('utf-8') if x else None,
    enable_auto_commit=True
)

# Suscripción manual necesaria para usar seek_to_beginning de forma explícita
# o dejamos que consumer.subscribe maneje la asignación automática.
consumer.subscribe([TOPIC])

try:
    # Bucle de lectura
    while True:
        # poll devuelve un diccionario de registros
        raw_msgs = consumer.poll(timeout_ms=1000)
        # Logica de Replay: Si acabamos de arrancar y es replay, volvemos a 0
        if MODO_REPLAY:
            print(">>> EJECUTANDO REPLAY: Rebobinando al offset 0...")
            # Necesitamos las particiones asignadas para rebobinar
            # poll() asegura que ya tenemos asignación
            assigned_partitions = consumer.assignment()
            consumer.seek_to_beginning(*assigned_partitions)
            MODO_REPLAY = False  # Desactivar flag para no buclear el replay

        for tp, messages in raw_msgs.items():
            for msg in messages:
                # Usamos .get() por seguridad: si el campo no viene, devuelve "N/A" en lugar de crashear
                code = msg.value.get('code', 'N/A')
                # <--- OJO: Es total_price, no total
                total = msg.value.get('total_price', 0)
                status = msg.value.get('order_status', 'Unknown')
                time_evt = msg.value.get('timestamp', '')

                print(f"""
                --------------------------------------------------
                [Partición: {msg.partition}] [Offset: {msg.offset}] [Key: {msg.key}]
                📅 Fecha:  {time_evt}
                📦 Codigo: {code}
                💰 Total:  ${total}
                abc Estado: {status}
                --------------------------------------------------
                """)
except KeyboardInterrupt:
    print("Consumer detenido.")
finally:
    consumer.close()
