package jwt

import (
	"errors"
	"fmt"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/dto"
)

func getJWTKey() ([]byte, error) {
	secret := os.Getenv("SECRET_KEY")

	if secret == "" {
		return nil, errors.New("SECRET_KEY is not configured")
	}

	return []byte(secret), nil
}

func GenerateToken(userID, username string) (string, error) {
	jwtKey, err := getJWTKey()
	if err != nil {
		return "", err
	}
	claims := &dto.ClaimsData{
		UserID:   userID,
		Username: username,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(15 * time.Minute)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtKey)
}

func VerifyToken(tokenString string) (*dto.ClaimsData, error) {
	jwtKey, err := getJWTKey()
	if err != nil {
		return nil, err
	}
	claims := &dto.ClaimsData{}
	token, err := jwt.ParseWithClaims(
		tokenString,
		claims,
		func(t *jwt.Token) (interface{}, error) {
			if t.Method != jwt.SigningMethodHS256 {
				return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
			}
			return jwtKey, nil
		})
	if err != nil || !token.Valid {
		return nil, errors.New("invalid token")
	}

	return claims, nil
}
