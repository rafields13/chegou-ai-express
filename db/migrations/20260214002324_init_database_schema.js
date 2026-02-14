export async function up(knex) {
    return await knex.raw(`
        CREATE TYPE user_role AS ENUM ('admin', 'manager', 'doorman', 'resident');

        CREATE TYPE package_status AS ENUM ('awaiting_pickup', 'delivered');

        CREATE TYPE notification_channel AS ENUM ('email', 'push', 'whatsapp');

        CREATE TABLE users (
            id UUID NOT NULL CONSTRAINT pk_users PRIMARY KEY DEFAULT gen_random_uuid(),
            email VARCHAR(255) NOT NULL CONSTRAINT uq_users_email UNIQUE,
            password TEXT NOT NULL,
            name VARCHAR(255) NOT NULL,
            phone CHAR(11) NOT NULL CONSTRAINT uq_users_phone UNIQUE,
            role user_role NOT NULL,
            avatar_url TEXT,
            created_at TIMESTAMPZ NOT NULL CONSTRAINT df_users_created_at DEFAULT now()
        );

        CREATE TABLE apartments (
            id UUID NOT NULL CONSTRAINT pk_apartments PRIMARY KEY DEFAULT gen_random_uuid(),
            number CHAR(3) NOT NULL CONSTRAINT uq_apartments_number UNIQUE,
            created_at TIMESTAMPZ NOT NULL CONSTRAINT df_apartments_created_at DEFAULT now()
        );

        CREATE TABLE residents (
            id UUID NOT NULL CONSTRAINT pk_residents PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL CONSTRAINT fk_residents_user_id REFERENCES users (id) ON DELETE CASCADE,
            apartment_id UUID NOT NULL CONSTRAINT fk_residents_apartment_id REFERENCES apartments (id) ON DELETE CASCADE,
            created_at TIMESTAMPZ NOT NULL CONSTRAINT df_residents_created_at DEFAULT now(),
            CONSTRAINT uq_residents_user_id_apartment_id UNIQUE (user_id, apartment_id)
        );

        CREATE TABLE packages (
            id UUID NOT NULL CONSTRAINT pk_packages PRIMARY KEY DEFAULT gen_random_uuid(),
            apartment_id UUID NOT NULL CONSTRAINT fk_packages_apartment_id REFERENCES apartments (id),
            tracking_code VARCHAR(255) NOT NULL,
            carrier_name VARCHAR(255) NOT NULL,
            observations TEXT,
            image_url TEXT NOT NULL,
            status package_status NOT NULL CONSTRAINT df_packages_status DEFAULT 'awaiting_pickup',
            pickup_code CHAR(6),
            received_at TIMESTAMPZ NOT NULL CONSTRAINT df_packages_received_at,
            received_by_doorman_user_id UUID NOT NULL CONSTRAINT fk_packages_received_by_doorman_user_id REFERENCES users (id),
            delivered_at TIMESTAMPZ,
            delivered_by_doorman_user_id UUID CONSTRAINT fk_packages_delivered_by_doorman_user_id REFERENCES users (id),
            retrieved_by_resident_user_id UUID CONSTRAINT fk_packages_retrieved_by_resident_user_id REFERENCES users (id)
        );

        CREATE TABLE invites (
            id UUID NOT NULL CONSTRAINT pk_invites PRIMARY KEY DEFAULT gen_random_uuid(),
            email VARCHAR(255) NOT NULL CONSTRAINT uq_invites_email UNIQUE,
            role user_role NOT NULL,
            expires_at TIMESTAMPZ NOT NULL CONSTRAINT df_invites_expires_at DEFAULT now() + interval '7 days',
            used_at TIMESTAMPZ,
            apartment_id UUID CONSTRAINT fk_invites_apartment_id REFERENCES apartments (id),
            created_by_user_id UUID NOT NULL CONSTRAINT fk_invites_created_by_user_id REFERENCES users (id),
            created_at TIMESTAMPZ NOT NULL CONSTRAINT df_invites_created_at DEFAULT now()
        );

        CREATE TABLE notification_preferences (
            id UUID NOT NULL CONSTRAINT pk_notification_preferences PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL CONSTRAINT fk_notification_preferences_user_id REFERENCES users (id) ON DELETE CASCADE,
            channel notification_channel NOT NULL,
            enabled BOOLEAN NOT NULL CONSTRAINT df_notifications_preferences_enabled DEFAULT true,
            created_at TIMESTAMPZ NOT NULL CONSTRAINT df_notifications_preferences_created_at DEFAULT now(),
            CONSTRAINT uq_notification_preferences_user_id_channel UNIQUE (user_id, channel)
        );

        CREATE TABLE notifications (
            id UUID NOT NULL CONSTRAINT pk_notifications PRIMARY KEY DEFAULT gen_random_uuid(),
            recipient_id UUID NOT NULL CONSTRAINT fk_notifications_recipient_id REFERENCES users (id) ON DELETE CASCADE,
            package_id UUID CONSTRAINT fk_notifications_package_id REFERENCES packages (id),
            channel notification_channel NOT NULL,
            title VARCHAR(255) NOT NULL,
            content TEXT NOT NULL,
            sent_at TIMESTAMPZ NOT NULL CONSTRAINT df_notifications_sent_at DEFAULT now(),
            read_at TIMESTAMPZ
        );
    `);
}

export async function down(knex) {
    return await knex.raw(`
        DROP TABLE IF EXISTS notifications;
        DROP TABLE IF EXISTS notification_preferences;
        DROP TABLE IF EXISTS invites;
        DROP TABLE IF EXISTS packages;
        DROP TABLE IF EXISTS residents;

        DROP TABLE IF EXISTS apartments;
        DROP TABLE IF EXISTS users;

        DROP TYPE IF EXISTS notification_channel;
        DROP TYPE IF EXISTS package_status;
        DROP TYPE IF EXISTS user_role;
    `);
}
