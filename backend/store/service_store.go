package store

import (
	"context"
	"errors"
	"time"

	"github.com/harshavardhanDml/final-touch/backend/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ServiceStore struct {
	pool *pgxpool.Pool
}

func NewServiceStore(pool *pgxpool.Pool) *ServiceStore {
	return &ServiceStore{pool: pool}
}

// Retrieve all services from PostgreSQL
func (s *ServiceStore) GetAllServices(
	ctx context.Context,
) ([]models.Service, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	rows, err := s.pool.Query(ctx, `
		SELECT id, name, price, duration
		FROM services
		ORDER BY id
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	services := make([]models.Service, 0)

	for rows.Next() {
		var service models.Service

		err := rows.Scan(
			&service.ID,
			&service.Name,
			&service.Price,
			&service.Duration,
		)
		if err != nil {
			return nil, err
		}

		services = append(services, service)
	}

	return services, rows.Err()
}

// Find a service by its ID
func (s *ServiceStore) GetServiceByID(
	ctx context.Context,
	id int,
) (models.Service, bool, error) {
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	var service models.Service

	err := s.pool.QueryRow(ctx, `
		SELECT id, name, price, duration
		FROM services
		WHERE id = $1
	`, id).Scan(
		&service.ID,
		&service.Name,
		&service.Price,
		&service.Duration,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return models.Service{}, false, nil
	}

	if err != nil {
		return models.Service{}, false, err
	}

	return service, true, nil
}
