pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                echo 'CloudOps source code is available in the workspace'
            }
        }

        stage('Backend Build') {
            steps {
                dir('backend') {
                    bat 'mvn clean package'
                }
            }
        }

        stage('Frontend Build') {
            steps {
                dir('frontend') {
                    bat 'npm ci'
                    bat 'npm run build'
                }
            }
        }

        stage('Build Summary') {
            steps {
                echo 'CloudOps build completed successfully!'
            }
        }
    }

    post {
        success {
            echo 'CloudOps CI pipeline completed successfully.'
        }
        failure {
            echo 'CloudOps CI pipeline failed. Check the console output.'
        }
    }
}

