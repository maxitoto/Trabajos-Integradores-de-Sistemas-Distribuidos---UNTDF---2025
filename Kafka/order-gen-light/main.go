package main

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/segmentio/kafka-go"
)

// Usamos la misma estructura de evento
type OrderCreatedEvent struct {
	Code        string    `json:"code"`
	OrderStatus string    `json:"order_status"`
	TotalPrice  int64     `json:"total_price"`
	Timestamp   time.Time `json:"timestamp"`
}

func main() {
	// 1. Configurar el Writer
	// IMPORTANTE: Usamos 'Balancer: &kafka.Hash{}' para asegurar 
	// que la Key decida la partición matemáticamente.
	w := &kafka.Writer{
		Addr:     kafka.TCP("localhost:9092"), // Ojo: si corres esto desde tu PC local usa localhost
		Topic:    "eventos-pedidos",
		Balancer: &kafka.Hash{}, 
	}
	defer w.Close()

	// 2. Definimos la secuencia INTERCALADA del ejercicio
	events := []struct {
		Key   string // El ID del pedido
		Event OrderCreatedEvent
	}{
		// 1. XUS557T8 → RESERVED
		{"XUS557T8", OrderCreatedEvent{"XUS557T8", "RESERVED", 1000, time.Now()}},
		// 2. DEFF8DXX → RESERVED
		{"DEFF8DXX", OrderCreatedEvent{"DEFF8DXX", "RESERVED", 2000, time.Now()}},
		// 3. XUS557T8 → RESERVED_PAID (La clave es la misma: XUS557T8)
		{"XUS557T8", OrderCreatedEvent{"XUS557T8", "RESERVED_PAID", 1000, time.Now()}},
		// 4. pedido_003 → RESERVED
		{"pedido_003", OrderCreatedEvent{"pedido_003", "RESERVED", 3000, time.Now()}},
		// 5. DEFF8DXX → RESERVED_PAID
		{"DEFF8DXX", OrderCreatedEvent{"DEFF8DXX", "RESERVED_PAID", 2000, time.Now()}},
		// 6. XUS557T8 → DELIVERED
		{"XUS557T8", OrderCreatedEvent{"XUS557T8", "DELIVERED", 1000, time.Now()}},
	}

	fmt.Println("--- Iniciando Demo de Orden ---")

	for i, e := range events {
		// Serializar
		val, _ := json.Marshal(e.Event)

		// Enviar
		err := w.WriteMessages(context.Background(),
			kafka.Message{
				Key:   []byte(e.Key), // <--- ESTA ES LA MAGIA: Misma Key = Misma Partición
				Value: val,
			},
		)

		if err != nil {
			fmt.Printf("Error enviando msg %d: %v\n", i, err)
		} else {
			fmt.Printf("Enviado [%d]: Key=%s, Estado=%s\n", i+1, e.Key, e.Event.OrderStatus)
		}
		
		// Pausa pequeña para que sea vea bien en el log
		time.Sleep(500 * time.Millisecond)
	}
	
	fmt.Println("--- Demo finalizada ---")
}